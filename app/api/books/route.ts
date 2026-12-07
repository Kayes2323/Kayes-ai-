// GET /api/books — list books, newest activity first.
// POST /api/books — create a book: { title, author?, edition?, totalPages? }.
// Edition matters: page numbers change by edition (FINAL-DECISION.md).
// Book notes are PRIVATE (dashboard only, never Telegram) — this route is dashboard-only.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const STATUSES = ["WILL_READ", "READING", "FINISHED", "PAUSED"] as const;

export async function GET() {
  const books = await prisma.book.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { notes: true, sessions: true } },
    },
  });
  return NextResponse.json({ books });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const title = typeof b.title === "string" ? b.title.trim() : "";
  if (!title) {
    return NextResponse.json({ error: "title is required." }, { status: 400 });
  }
  const totalPages =
    typeof b.totalPages === "number" && Number.isInteger(b.totalPages) && b.totalPages > 0
      ? b.totalPages
      : undefined;
  const status =
    typeof b.status === "string" && (STATUSES as readonly string[]).includes(b.status)
      ? (b.status as (typeof STATUSES)[number])
      : undefined;

  const book = await prisma.book.create({
    data: {
      title: title.slice(0, 300),
      author: typeof b.author === "string" ? b.author.trim().slice(0, 200) || null : null,
      edition: typeof b.edition === "string" ? b.edition.trim().slice(0, 100) || null : null,
      totalPages,
      status,
    },
  });
  return NextResponse.json({ book }, { status: 201 });
}
