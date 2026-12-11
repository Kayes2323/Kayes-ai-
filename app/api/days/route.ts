// GET /api/days — ?date=YYYY-MM-DD for one day, or the 30 most recent days.
// POST /api/days — create or update a day (upsert by date):
//   { date?: "YYYY-MM-DD" (defaults to today, Dhaka), diary?, learnings?, skillsImproved?,
//     pagesRead?, mood?, bookId? }.
// The diary is PRIVATE — dashboard only, never Telegram, never a cloud AI.
// Arrays replace the stored ones (they are the day's full list, not an append).
// Backend: Firestore `dayEntries`; the document id IS the date, so one day = one doc.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, parseDay, readJson, shape, stamp, tokenize, toApi, type Doc } from "@/lib/db";

function cleanStrings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 50);
}

async function withBook(day: Doc): Promise<Doc> {
  const bookId = day.bookId;
  if (typeof bookId !== "string" || !bookId) return { ...day, book: null };
  const b = toApi(await col(COL.books).doc(bookId).get());
  return { ...day, book: b ? { id: b.id, title: b.title } : null };
}

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const dateParam = req.nextUrl.searchParams.get("date");
  if (dateParam) {
    const date = parseDay(dateParam);
    if (!date) return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });
    const day = toApi(await col(COL.dayEntries).doc(date).get());
    return NextResponse.json({ day: day ? await withBook(day) : null });
  }
  const snap = await col(COL.dayEntries).orderBy("date", "desc").limit(30).get();
  const days = await Promise.all(snap.docs.map((d) => withBook(shape(d.id, d.data()))));
  return NextResponse.json({ days });
}

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const date = parseDay(b.date);
  if (!date) return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });

  const patch: Record<string, unknown> = {};
  if (typeof b.diary === "string") patch.diary = b.diary.trim().slice(0, 10000) || null;
  const learnings = cleanStrings(b.learnings);
  if (learnings !== undefined) patch.learnings = learnings;
  const skills = cleanStrings(b.skillsImproved);
  if (skills !== undefined) patch.skillsImproved = skills;
  if (typeof b.pagesRead === "number" && Number.isInteger(b.pagesRead) && b.pagesRead >= 0) {
    patch.pagesRead = b.pagesRead;
  }
  if (typeof b.mood === "string") patch.mood = b.mood.trim().slice(0, 50) || null;
  if (typeof b.bookId === "string" && b.bookId.trim()) patch.bookId = b.bookId.trim();

  const ref = col(COL.dayEntries).doc(date);
  const existing = await ref.get();
  const prev = (existing.data() ?? {}) as Record<string, unknown>;
  const merged = {
    // defaults for a brand-new day (same as the old Prisma defaults)
    diary: null,
    learnings: [],
    skillsImproved: [],
    mood: null,
    bookId: null,
    pagesRead: 0,
    ...(existing.exists ? prev : stamp()),
    ...patch,
    date,
    updatedAt: nowIso(),
  } as Record<string, unknown>;
  // Search covers the diary text only (same as the old full-text index).
  merged.searchKeywords = tokenize(merged.diary as string | null);
  await ref.set(merged);
  return NextResponse.json({ day: shape(date, merged) });
}

export const GET = safe(GET_impl);
export const POST = safe(POST_impl);
