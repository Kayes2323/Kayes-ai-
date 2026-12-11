// GET /api/briefing — Daily Briefing, 7:30 AM Dhaka (V2.1 $0 job #1).
// Builds a morning briefing from Vault data ONLY — no external news API,
// no paid service. Two modes:
//
//   * Cron mode (default, no query param): the Vercel Cron call.
//     Guard: CRON_SECRET is REQUIRED (fails closed, same as /api/nudge); the caller
//       must send Authorization: Bearer <CRON_SECRET>. Anything else gets 401.
//     The briefing is sent as ONE Telegram message to TELEGRAM_CHAT_ID,
//     and the same briefing is returned as JSON.
//   * View mode (?view=1): for the dashboard page (/briefing).
//     Requires the owner's Firebase ID token (or the CRON_SECRET bearer) — it is no
//     longer public (the old build exposed learnings here without auth).
//     Telegram is NEVER sent in view mode, only JSON is returned.
//
// PRIVACY (FINAL-DECISION.md): Telegram is PUBLIC-only. The Telegram message
// therefore contains NO diary text and NO private note text — only habit
// names, book titles + page progress, counts of yesterday's learnings/skills,
// and PUBLIC inbox entries. The full learnings text is in the JSON only,
// which the private dashboard renders. The diary field is never included
// in either output — a morning briefing does not need it.
//
// Dates are Dhaka calendar dates (UTC+6). Vercel runs in UTC, so "today"
// is computed with the Dhaka offset, not the server's local date.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { checkCronSecret, requireOwnerOrCron } from "@/lib/auth";
import { COL, col, listAll, listWhereEq, sortBy, toApi, type Doc } from "@/lib/db";

const DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

// Dhaka calendar date (YYYY-MM-DD) for "now", and for N days ago.
function dhakaDayKey(daysAgo = 0): string {
  const dhakaNow = new Date(Date.now() + DHAKA_OFFSET_MS);
  dhakaNow.setUTCDate(dhakaNow.getUTCDate() - daysAgo);
  return dhakaNow.toISOString().slice(0, 10);
}

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// Streak = consecutive days ending today (or yesterday, if today is not
// checked yet) with done=true. Same logic as /api/habits — computed from
// HabitCheck, never stored, never stale.
function computeStreak(doneDates: Set<string>, todayKey: string): number {
  const cursor = new Date(`${todayKey}T00:00:00.000Z`);
  if (!doneDates.has(dayKey(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (doneDates.has(dayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

type BriefingHabit = {
  id: string;
  name: string;
  why: string | null;
  replacement: string | null;
  streak: number;
  checkedToday: boolean;
  todayDone: boolean | null;
};

type BriefingBook = {
  id: string;
  title: string;
  author: string | null;
  currentPage: number;
  totalPages: number | null;
  progressPct: number | null;
  lastNote: { page: number; text: string; createdAt: string } | null;
};

type BriefingDay = {
  date: string;
  learnings: string[];
  skillsImproved: string[];
  pagesRead: number;
  mood: string | null;
  bookTitle: string | null;
} | null;

type BriefingInboxItem = {
  id: string;
  rawText: string;
  source: string;
  privacyClass: string;
  createdAt: string;
};

async function buildBriefing() {
  const todayKey = dhakaDayKey(0);
  const yesterdayKey = dhakaDayKey(1);

  // (1) Today's habits due: all habits + today's check status + streak.
  const habits = await listAll(COL.habits, { orderBy: "createdAt", dir: "desc" });
  const briefingHabits: BriefingHabit[] = await Promise.all(
    habits.map(async (h) => {
      const checks = sortBy(await listWhereEq(COL.habitChecks, "habitId", h.id), "date", "desc").slice(0, 60);
      const day = (c: Doc) => String(c.date).slice(0, 10);
      const doneDates = new Set<string>(checks.filter((c) => c.done).map(day));
      const todaysCheck = checks.find((c) => day(c) === todayKey);
      return {
        id: h.id,
        name: String(h.name),
        why: (h.why as string | null) ?? null,
        replacement: (h.replacement as string | null) ?? null,
        streak: computeStreak(doneDates, todayKey),
        checkedToday: todaysCheck !== undefined,
        todayDone: (todaysCheck?.done as boolean | undefined) ?? null,
      };
    }),
  );

  // (2) Books in progress: title, current/total pages, last note.
  const reading = sortBy(await listWhereEq(COL.books, "status", "READING"), "updatedAt", "desc");
  const briefingBooks: BriefingBook[] = await Promise.all(
    reading.map(async (b) => {
      const notes = sortBy(await listWhereEq(COL.bookNotes, "bookId", b.id), "createdAt", "desc");
      const last = notes[0];
      const currentPage = (b.currentPage as number) ?? 0;
      const totalPages = (b.totalPages as number | null) ?? null;
      return {
        id: b.id,
        title: String(b.title),
        author: (b.author as string | null) ?? null,
        currentPage,
        totalPages,
        progressPct: totalPages && totalPages > 0 ? Math.min(100, Math.round((currentPage / totalPages) * 100)) : null,
        lastNote: last
          ? { page: last.page as number, text: String(last.text), createdAt: String(last.createdAt) }
          : null,
      };
    }),
  );

  // (3) Yesterday's DayEntry + (4) today's DayEntry, if it exists.
  const toBriefingDay = async (row: Doc): Promise<NonNullable<BriefingDay>> => {
    const bookId = row.bookId;
    const book = typeof bookId === "string" && bookId ? toApi(await col(COL.books).doc(bookId).get()) : null;
    return {
      date: String(row.date).slice(0, 10),
      learnings: (row.learnings as string[]) ?? [],
      skillsImproved: (row.skillsImproved as string[]) ?? [],
      pagesRead: (row.pagesRead as number) ?? 0,
      mood: (row.mood as string | null) ?? null,
      bookTitle: book ? String(book.title) : null,
    };
  };
  const [yesterdayRow, todayRow] = await Promise.all([
    col(COL.dayEntries).doc(yesterdayKey).get().then(toApi),
    col(COL.dayEntries).doc(todayKey).get().then(toApi),
  ]);
  const yesterdayDay: BriefingDay = yesterdayRow ? await toBriefingDay(yesterdayRow) : null;
  const todayDay: BriefingDay = todayRow ? await toBriefingDay(todayRow) : null;

  // (5) Last 5 inbox entries (any privacy class — JSON is for the private
  // dashboard; the Telegram message filters to PUBLIC only, see below).
  const inboxRows = await listAll(COL.inboxEntries, { orderBy: "createdAt", dir: "desc", limit: 5 });
  const inbox: BriefingInboxItem[] = inboxRows.map((e) => ({
    id: e.id,
    rawText: String(e.rawText),
    source: String(e.source),
    privacyClass: String(e.privacyClass),
    createdAt: String(e.createdAt),
  }));

  return {
    date: todayKey,
    generatedAt: new Date().toISOString(),
    habits: briefingHabits,
    books: briefingBooks,
    yesterday: yesterdayDay,
    today: todayDay,
    inbox,
  };
}

type Briefing = Awaited<ReturnType<typeof buildBriefing>>;

// One short Telegram message, in Banglish. Plain text (no parse_mode —
// same as /api/nudge — so no escaping bugs). Telegram's limit is 4096
// characters; sections are truncated so the message always fits.
function formatTelegramMessage(b: Briefing): string {
  const lines: string[] = [];
  lines.push(`KAYES AI — Morning Briefing, ${b.date}`);
  lines.push(`Good morning, Kayes! Ajker din ta shuru korar age ek nazar:`);
  lines.push("");

  // Habits
  lines.push("HABITS AJKE:");
  if (b.habits.length === 0) {
    lines.push("- Kono habit set kora nai ekhono.");
  } else {
    for (const h of b.habits) {
      const mark = h.todayDone === true ? "done ✓" : h.todayDone === false ? "missed ✗" : "baki";
      lines.push(`- ${h.name} — ${mark} (streak ${h.streak} din)`);
    }
  }
  lines.push("");

  // Books
  lines.push("BOI PORCHHO:");
  if (b.books.length === 0) {
    lines.push("- Ekhon kono boi reading-e nai.");
  } else {
    for (const book of b.books) {
      const pages =
        book.totalPages !== null
          ? `${book.currentPage}/${book.totalPages} p. (${book.progressPct}%)`
          : `${book.currentPage} p.`;
      lines.push(`- ${book.title} — ${pages}`);
    }
  }
  lines.push("");

  // Yesterday — counts only, no private text on Telegram.
  lines.push("GOTOKAL:");
  if (!b.yesterday) {
    lines.push("- Gotokal er kono entry nai — ajke likhe felo.");
  } else {
    const y = b.yesterday;
    lines.push(`- Shikhle: ${y.learnings.length} ta, skill: ${y.skillsImproved.length} ta, porle: ${y.pagesRead} p.`);
    lines.push(`- Details dashboard-e dekho: /briefing`);
  }
  lines.push("");

  // Inbox — PUBLIC entries only (Telegram is PUBLIC-only by rule).
  const publicInbox = b.inbox.filter((e) => e.privacyClass === "PUBLIC");
  lines.push("INBOX (shesh 5):");
  if (publicInbox.length === 0) {
    lines.push("- Notun kichu nai.");
  } else {
    for (const e of publicInbox) {
      const text = e.rawText.replace(/\s+/g, " ").trim().slice(0, 120);
      lines.push(`- ${text}`);
    }
  }

  const message = lines.join("\n");
  return message.length > 4000 ? message.slice(0, 3997) + "…" : message;
}

async function sendTelegram(text: string): Promise<{ ok: boolean; status: number; detail: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return { ok: false, status: 0, detail: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not set." };
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  const detail = res.ok ? "" : await res.text().catch(() => "");
  return { ok: res.ok, status: res.status, detail: detail.slice(0, 200) };
}

async function GET_impl(req: NextRequest) {
  const viewMode = req.nextUrl.searchParams.get("view") === "1";

  // View mode (dashboard): owner token or CRON_SECRET. Cron mode: CRON_SECRET (fails closed).
  const denied = viewMode ? await requireOwnerOrCron(req) : checkCronSecret(req);
  if (denied) return denied;

  let briefing: Briefing;
  try {
    briefing = await buildBriefing();
  } catch (err) {
    console.error("Briefing build failed:", err);
    return NextResponse.json({ error: "Could not build the briefing." }, { status: 500 });
  }

  if (viewMode) {
    return NextResponse.json({ ...briefing, sent: false, viewOnly: true });
  }

  // Cron mode: send ONE Telegram message. If the chat id / token is missing,
  // still return the JSON and log a clear warning — never crash.
  const result = await sendTelegram(formatTelegramMessage(briefing));
  if (!result.ok) {
    console.warn(
      "Briefing Telegram send skipped/failed:",
      result.detail || `HTTP ${result.status}`,
    );
    return NextResponse.json(
      {
        ...briefing,
        sent: false,
        telegramWarning:
          result.status === 0
            ? "TELEGRAM_CHAT_ID (or TELEGRAM_BOT_TOKEN) is not set — briefing was built but NOT sent. Set it in Vercel env vars."
            : `Telegram send failed (HTTP ${result.status}). Briefing was built but NOT sent.`,
      },
      { status: result.status === 0 ? 200 : 502 },
    );
  }
  return NextResponse.json({ ...briefing, sent: true, sentAt: new Date().toISOString() });
}

export const GET = safe(GET_impl);
