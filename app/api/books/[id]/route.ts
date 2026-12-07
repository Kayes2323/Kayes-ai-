// GET /api/books/[id] — one book with its page-wise notes, reading sessions
//   and pages read today.
// PATCH /api/books/[id] — { currentPage?, status?, rating?, startedAt?, finishedAt? }.
//   status must be WILL_READ | READING | FINISHED | PAUSED; rating 1–5.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const STATUSES = ["WILL_READ", "READING", "FINISHED", "PAUSED"] as const;

function todayDate(): Date {
  // Day boundary in UTC — good enough for a single-owner vault.
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await prisma.book.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { page: "asc" } },
      sessions: { orderBy: { date: "desc" }, take: 30 },
    },
  });
  if (!book) {
    return NextResponse.json({ error: "Book not found." }, { status: 404 });
  }
  const todaySessions = await prisma.readingSession.findMany({
    where: { bookId: id, date: todayDate() },
    select: { startPage: true, endPage: true },
  });
  const pagesToday = todaySessions.reduce(
    (sum: number, s: { startPage: number; endPage: number }) => sum + (s.endPage - s.startPage),
    0,
  );
  return NextResponse.json({ book, pagesToday });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const data: Record<string, unknown> = {};

  if (typeof b.currentPage === "number" && Number.isInteger(b.currentPage) && b.currentPage >= 0) {
    data.currentPage = b.currentPage;
  }
  if (typeof b.status === "string" && (STATUSES as readonly string[]).includes(b.status)) {
    data.status = b.status;
  }
  if (typeof b.rating === "number" && Number.isInteger(b.rating) && b.rating >= 1 && b.rating <= 5) {
    data.rating = b.rating;
  }
  if (typeof b.startedAt === "string" && !Number.isNaN(Date.parse(b.startedAt))) {
    data.startedAt = new Date(b.startedAt);
  }
  if (typeof b.finishedAt === "string" && !Number.isNaN(Date.parse(b.finishedAt))) {
    data.finishedAt = new Date(b.finishedAt);
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "Nothing valid to update (currentPage, status, rating, startedAt, finishedAt)." },
      { status: 400 },
    );
  }

  try {
    const book = await prisma.book.update({ where: { id }, data });
    return NextResponse.json({ book });
  } catch {
    return NextResponse.json({ error: "Book not found." }, { status: 404 });
  }
}
