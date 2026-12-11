// POST /api/books/[id]/notes — save a page-wise note: { page, text }.
// Book notes are PRIVATE (LOCAL ONLY per FINAL-DECISION.md) — dashboard only.
// Saving a note past the current page also moves currentPage forward.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, readJson, shape, stamp, tokenize } from "@/lib/db";
import { adminDb } from "@/lib/firebase-admin";

async function POST_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const page = typeof b.page === "number" && Number.isInteger(b.page) ? b.page : null;
  const text = typeof b.text === "string" ? b.text.trim() : "";
  if (page === null || page < 1) {
    return NextResponse.json({ error: "page (a positive integer) is required." }, { status: 400 });
  }
  if (!text) return NextResponse.json({ error: "text is required." }, { status: 400 });

  const bookRef = col(COL.books).doc(id);
  const book = await bookRef.get();
  if (!book.exists) return NextResponse.json({ error: "Book not found." }, { status: 404 });

  const clean = text.slice(0, 5000);
  const data = { ...stamp(), bookId: id, page, text: clean, searchKeywords: tokenize(clean) };
  const noteRef = col(COL.bookNotes).doc();
  const batch = adminDb().batch();
  batch.set(noteRef, data);
  const currentPage = (book.data()?.currentPage as number | undefined) ?? 0;
  batch.update(bookRef, page > currentPage ? { currentPage: page, updatedAt: nowIso() } : { updatedAt: nowIso() });
  await batch.commit();

  return NextResponse.json({ note: shape(noteRef.id, data) }, { status: 201 });
}

export const POST = safe(POST_impl);
