// POST /api/books/[id]/notes — save a page-wise note: { page, text }.
// Book notes are PRIVATE (LOCAL ONLY per FINAL-DECISION.md) — dashboard only.
// Saving a note past the current page also moves currentPage forward.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const page = typeof b.page === "number" && Number.isInteger(b.page) ? b.page : null;
  const text = typeof b.text === "string" ? b.text.trim() : "";
  if (page === null || page < 1) {
    return NextResponse.json({ error: "page (a positive integer) is required." }, { status: 400 });
  }
  if (!text) {
    return NextResponse.json({ error: "text is required." }, { status: 400 });
  }

  const book = await prisma.book.findUnique({ where: { id }, select: { id: true, currentPage: true } });
  if (!book) {
    return NextResponse.json({ error: "Book not found." }, { status: 404 });
  }

  const note = await prisma.bookNote.create({
    data: { bookId: id, page, text: text.slice(0, 5000) },
  });
  if (page > book.currentPage) {
    await prisma.book.update({ where: { id }, data: { currentPage: page } });
  }
  return NextResponse.json({ note }, { status: 201 });
}
