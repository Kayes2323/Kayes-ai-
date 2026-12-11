// POST /api/books/[id]/sessions — log one reading sitting:
//   { startPage, endPage, date?: "YYYY-MM-DD" (defaults to today, Dhaka) }.
// pagesRead = endPage - startPage, computed here, never typed by hand.
// Saving a session also moves the book's currentPage to endPage when further.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, parseDay, readJson, shape, stamp } from "@/lib/db";
import { adminDb } from "@/lib/firebase-admin";

async function POST_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const startPage = typeof b.startPage === "number" && Number.isInteger(b.startPage) ? b.startPage : null;
  const endPage = typeof b.endPage === "number" && Number.isInteger(b.endPage) ? b.endPage : null;
  const date = parseDay(b.date);
  if (startPage === null || startPage < 0 || endPage === null || endPage < startPage) {
    return NextResponse.json(
      { error: "startPage and endPage are required, endPage must be >= startPage." },
      { status: 400 },
    );
  }
  if (!date) return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });

  const bookRef = col(COL.books).doc(id);
  const book = await bookRef.get();
  if (!book.exists) return NextResponse.json({ error: "Book not found." }, { status: 404 });

  const data = { ...stamp(), bookId: id, date, startPage, endPage };
  const sessionRef = col(COL.readingSessions).doc();
  const batch = adminDb().batch();
  batch.set(sessionRef, data);
  const currentPage = (book.data()?.currentPage as number | undefined) ?? 0;
  batch.update(bookRef, endPage > currentPage ? { currentPage: endPage, updatedAt: nowIso() } : { updatedAt: nowIso() });
  await batch.commit();

  return NextResponse.json({ session: shape(sessionRef.id, data), pagesRead: endPage - startPage }, { status: 201 });
}

export const POST = safe(POST_impl);
