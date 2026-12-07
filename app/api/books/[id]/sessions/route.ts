// POST /api/books/[id]/sessions — log one reading sitting:
//   { startPage, endPage, date?: "YYYY-MM-DD" (defaults to today) }.
// pagesRead = endPage - startPage, computed here, never typed by hand.
// Saving a session also moves the book's currentPage to endPage when further.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function parseDay(value: unknown): Date | null {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const d = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (value === undefined) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  return null;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const startPage =
    typeof b.startPage === "number" && Number.isInteger(b.startPage) ? b.startPage : null;
  const endPage = typeof b.endPage === "number" && Number.isInteger(b.endPage) ? b.endPage : null;
  const date = parseDay(b.date);
  if (startPage === null || startPage < 0 || endPage === null || endPage < startPage) {
    return NextResponse.json(
      { error: "startPage and endPage are required, endPage must be >= startPage." },
      { status: 400 },
    );
  }
  if (!date) {
    return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });
  }

  const book = await prisma.book.findUnique({ where: { id }, select: { id: true, currentPage: true } });
  if (!book) {
    return NextResponse.json({ error: "Book not found." }, { status: 404 });
  }

  const session = await prisma.readingSession.create({
    data: { bookId: id, date, startPage, endPage },
  });
  if (endPage > book.currentPage) {
    await prisma.book.update({ where: { id }, data: { currentPage: endPage } });
  }
  return NextResponse.json({ session, pagesRead: endPage - startPage }, { status: 201 });
}
