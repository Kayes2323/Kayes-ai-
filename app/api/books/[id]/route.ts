// GET /api/books/[id] — one book with its page-wise notes, reading sessions
//   and pages read today (Dhaka calendar day).
// PATCH /api/books/[id] — { currentPage?, status?, rating?, startedAt?, finishedAt? }.
//   status must be WILL_READ | READING | FINISHED | PAUSED; rating 1–5.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, dhakaDay, listWhereEq, nowIso, readJson, sortBy, toApi } from "@/lib/db";

const STATUSES = ["WILL_READ", "READING", "FINISHED", "PAUSED"] as const;

async function GET_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const book = toApi(await col(COL.books).doc(id).get());
  if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });

  const [notes, sessions] = await Promise.all([
    listWhereEq(COL.bookNotes, "bookId", id),
    listWhereEq(COL.readingSessions, "bookId", id),
  ]);
  const today = `${dhakaDay()}T00:00:00.000Z`;
  const pagesToday = sessions
    .filter((s) => s.date === today)
    .reduce((sum, s) => sum + ((s.endPage as number) - (s.startPage as number)), 0);

  return NextResponse.json({
    book: {
      ...book,
      notes: sortBy(notes, "page", "asc"),
      sessions: sortBy(sessions, "date", "desc").slice(0, 30),
    },
    pagesToday,
  });
}

async function PATCH_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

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
    data.startedAt = new Date(b.startedAt).toISOString();
  }
  if (typeof b.finishedAt === "string" && !Number.isNaN(Date.parse(b.finishedAt))) {
    data.finishedAt = new Date(b.finishedAt).toISOString();
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "Nothing valid to update (currentPage, status, rating, startedAt, finishedAt)." },
      { status: 400 },
    );
  }

  const ref = col(COL.books).doc(id);
  const existing = await ref.get();
  if (!existing.exists) return NextResponse.json({ error: "Book not found." }, { status: 404 });
  await ref.update({ ...data, updatedAt: nowIso() });
  return NextResponse.json({ book: toApi(await ref.get()) });
}

export const GET = safe(GET_impl);
export const PATCH = safe(PATCH_impl);
