// GET /api/search?q=... — find what was saved, at once.
// Two levels (Job 1). Level 3 (semantic / pgvector) comes in a later job.
//   Level 1 — exact: book title contains q (case-insensitive), or a BookNote on
//     the exact page number when q is a number; video title contains q.
//   Level 2 — full-text: Postgres plainto_tsquery over InboxEntry.rawText,
//     BookNote.text, DayEntry.diary, Idea.text, Video (title/channel/whyMatters)
//     and Podcast (show/episode/keyLearnings).
// Response: { q, level: "exact" | "fulltext" | "both", results: {
//   inbox: [...], books: [...], notes: [...], days: [...], ideas: [...],
//   videos: [...], podcasts: [...] } }
//   Each item carries its table id + createdAt so the dashboard can link to it.
// The raw SQL below is PARAMETERIZED — q is passed as a bound parameter through
// Prisma's $queryRaw template tag, never interpolated into the SQL string.
// Empty q → 400. No AI calls here; search is pure Postgres.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type InboxRow = { id: string; rawText: string; source: string; createdAt: Date };
type NoteRow = { id: string; bookId: string; page: number; text: string; createdAt: Date };
type DayRow = { id: string; date: Date; diary: string | null; createdAt: Date };
type IdeaRow = { id: string; text: string; createdAt: Date };
type VideoRow = { id: string; url: string; title: string; channel: string | null; createdAt: Date };
type PodcastRow = { id: string; show: string; episode: string; createdAt: Date };

const LIMIT = 20;

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return NextResponse.json({ error: "Query parameter ?q= is required." }, { status: 400 });
  }

  const pageNumber = /^\d+$/.test(q) ? parseInt(q, 10) : null;

  // --- Level 1: exact ---
  const books = await prisma.book.findMany({
    where: { title: { contains: q, mode: "insensitive" } },
    select: { id: true, title: true, author: true, currentPage: true, status: true },
    take: LIMIT,
  });

  const exactNotes =
    pageNumber !== null
      ? await prisma.bookNote.findMany({
          where: { page: pageNumber },
          select: { id: true, bookId: true, page: true, text: true, createdAt: true },
          take: LIMIT,
        })
      : [];

  const exactVideos = await prisma.video.findMany({
    where: { title: { contains: q, mode: "insensitive" } },
    select: { id: true, url: true, title: true, channel: true, createdAt: true },
    take: LIMIT,
  });

  // --- Level 2: full-text (parameterized — q is a bound parameter, never SQL text) ---
  const inbox = (await prisma.$queryRaw`
    SELECT id, "rawText", source, "createdAt"
    FROM "InboxEntry"
    WHERE to_tsvector('english', "rawText") @@ plainto_tsquery('english', ${q})
    ORDER BY "createdAt" DESC
    LIMIT ${LIMIT}
  `) as InboxRow[];

  const notes = (await prisma.$queryRaw`
    SELECT id, "bookId", page, text, "createdAt"
    FROM "BookNote"
    WHERE to_tsvector('english', text) @@ plainto_tsquery('english', ${q})
    ORDER BY "createdAt" DESC
    LIMIT ${LIMIT}
  `) as NoteRow[];

  const days = (await prisma.$queryRaw`
    SELECT id, date, diary, "createdAt"
    FROM "DayEntry"
    WHERE diary IS NOT NULL
      AND to_tsvector('english', diary) @@ plainto_tsquery('english', ${q})
    ORDER BY date DESC
    LIMIT ${LIMIT}
  `) as DayRow[];

  const ideas = (await prisma.$queryRaw`
    SELECT id, text, "createdAt"
    FROM "Idea"
    WHERE to_tsvector('english', text) @@ plainto_tsquery('english', ${q})
    ORDER BY "createdAt" DESC
    LIMIT ${LIMIT}
  `) as IdeaRow[];

  const videos = (await prisma.$queryRaw`
    SELECT id, url, title, channel, "createdAt"
    FROM "Video"
    WHERE to_tsvector('english', coalesce(title, '') || ' ' || coalesce(channel, '') || ' ' || coalesce("whyMatters", '')) @@ plainto_tsquery('english', ${q})
    ORDER BY "createdAt" DESC
    LIMIT ${LIMIT}
  `) as VideoRow[];

  const podcasts = (await prisma.$queryRaw`
    SELECT id, show, episode, "createdAt"
    FROM "Podcast"
    WHERE to_tsvector('english', coalesce(show, '') || ' ' || coalesce(episode, '') || ' ' || array_to_string("keyLearnings", ' ')) @@ plainto_tsquery('english', ${q})
    ORDER BY "createdAt" DESC
    LIMIT ${LIMIT}
  `) as PodcastRow[];

  const hasExact = books.length > 0 || exactNotes.length > 0 || exactVideos.length > 0;
  const hasFulltext =
    inbox.length > 0 ||
    notes.length > 0 ||
    days.length > 0 ||
    ideas.length > 0 ||
    videos.length > 0 ||
    podcasts.length > 0;

  return NextResponse.json({
    q,
    level: hasExact && hasFulltext ? "both" : hasExact ? "exact" : "fulltext",
    results: {
      inbox,
      books,
      notes: [...exactNotes, ...notes.filter((n: NoteRow) => !exactNotes.some((e: NoteRow) => e.id === n.id))],
      days,
      ideas,
      videos: [...exactVideos, ...videos.filter((v: VideoRow) => !exactVideos.some((e: VideoRow) => e.id === v.id))],
      podcasts,
    },
  });
}
