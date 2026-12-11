// GET /api/search?q=... — find what was saved, at once. $0: pure Firestore, no paid search.
// Two levels (semantic search comes in a later job).
//   Level 1 — exact: book title contains q (case-insensitive), or a BookNote on the
//     exact page number when q is a number; video title contains q.
//     (Books and videos are few, so "contains" runs in memory.)
//   Level 2 — keyword: every document carries a lower-case `searchKeywords` token
//     array written at save time (Unicode-aware, so Bangla works). We query
//     `array-contains` on the first token and require ALL tokens in memory (AND).
//     Whole-word matching — no stemming and no typo tolerance, unlike Postgres
//     full-text. Searched: inboxEntries.rawText, bookNotes.text, dayEntries.diary,
//     ideas.text, videos (title/channel/whyMatters), podcasts (show/episode/keyLearnings).
// Response: { q, level: "exact" | "fulltext" | "both", results: {
//   inbox, books, notes, days, ideas, videos, podcasts } } — same shape as before.
// Empty q → 400. No AI calls here.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, listAll, sortBy, tokenize, type Doc } from "@/lib/db";

const LIMIT = 20;

function pick(d: Doc, fields: string[]): Doc {
  const out: Doc = { id: d.id };
  for (const f of fields) out[f] = d[f] ?? null;
  return out;
}

async function keywordSearch(
  name: (typeof COL)[keyof typeof COL],
  tokens: string[],
  fields: string[],
  sortField = "createdAt",
): Promise<Doc[]> {
  if (tokens.length === 0) return [];
  // Query on the longest token (usually the most selective), then AND the rest in memory.
  const first = [...tokens].sort((a, b) => b.length - a.length)[0];
  const snap = await col(name).where("searchKeywords", "array-contains", first).limit(300).get();
  const rows: Doc[] = [];
  for (const d of snap.docs) {
    const data = d.data();
    const kw = new Set<string>((data.searchKeywords as string[] | undefined) ?? []);
    if (!tokens.every((t) => kw.has(t))) continue;
    rows.push({ id: d.id, ...data });
  }
  return sortBy(rows, sortField, "desc")
    .slice(0, LIMIT)
    .map((r) => {
      const out = pick(r, fields);
      // day strings -> ISO, like the rest of the API
      if (typeof out.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(out.date)) out.date = `${out.date}T00:00:00.000Z`;
      return out;
    });
}

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ error: "Query parameter ?q= is required." }, { status: 400 });

  const lower = q.toLowerCase();
  const pageNumber = /^\d+$/.test(q) ? parseInt(q, 10) : null;
  const tokens = tokenize(q);

  // --- Level 1: exact ---
  const allBooks = await listAll(COL.books);
  const books = allBooks
    .filter((b) => String(b.title ?? "").toLowerCase().includes(lower))
    .slice(0, LIMIT)
    .map((b) => pick(b, ["title", "author", "currentPage", "status"]));

  const exactNotes: Doc[] =
    pageNumber !== null
      ? (await col(COL.bookNotes).where("page", "==", pageNumber).limit(LIMIT).get()).docs.map((d) =>
          pick({ id: d.id, ...d.data() }, ["bookId", "page", "text", "createdAt"]),
        )
      : [];

  const allVideos = await listAll(COL.videos);
  const exactVideos = allVideos
    .filter((v) => String(v.title ?? "").toLowerCase().includes(lower))
    .slice(0, LIMIT)
    .map((v) => pick(v, ["url", "title", "channel", "createdAt"]));

  // --- Level 2: keyword ---
  const [inbox, notes, days, ideas, videos, podcasts] = await Promise.all([
    keywordSearch(COL.inboxEntries, tokens, ["rawText", "source", "createdAt"]),
    keywordSearch(COL.bookNotes, tokens, ["bookId", "page", "text", "createdAt"]),
    keywordSearch(COL.dayEntries, tokens, ["date", "diary", "createdAt"], "date"),
    keywordSearch(COL.ideas, tokens, ["text", "createdAt"]),
    keywordSearch(COL.videos, tokens, ["url", "title", "channel", "createdAt"]),
    keywordSearch(COL.podcasts, tokens, ["show", "episode", "createdAt"]),
  ]);

  const hasExact = books.length > 0 || exactNotes.length > 0 || exactVideos.length > 0;
  const hasFulltext =
    inbox.length > 0 || notes.length > 0 || days.length > 0 || ideas.length > 0 || videos.length > 0 || podcasts.length > 0;

  return NextResponse.json({
    q,
    level: hasExact && hasFulltext ? "both" : hasExact ? "exact" : "fulltext",
    results: {
      inbox,
      books,
      notes: [...exactNotes, ...notes.filter((n) => !exactNotes.some((e) => e.id === n.id))],
      days,
      ideas,
      videos: [...exactVideos, ...videos.filter((v) => !exactVideos.some((e) => e.id === v.id))],
      podcasts,
    },
  });
}

export const GET = safe(GET_impl);
