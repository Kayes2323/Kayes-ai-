// GET /api/books — list books, newest activity first.
// POST /api/books — create a book: { title, author?, edition?, totalPages?, status? }.
// Edition matters: page numbers change by edition (FINAL-DECISION.md).
// Book notes are PRIVATE (dashboard only, never Telegram) — this route is dashboard-only.
// Backend: Firestore `books` (owner-only; the caller's Firebase ID token is verified).
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, listAll, readJson, shape, stamp } from "@/lib/db";

const STATUSES = ["WILL_READ", "READING", "FINISHED", "PAUSED"] as const;

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const books = await listAll(COL.books, { orderBy: "updatedAt", dir: "desc" });
  const withCounts = await Promise.all(
    books.map(async (b) => {
      const [notes, sessions] = await Promise.all([
        col(COL.bookNotes).where("bookId", "==", b.id).count().get(),
        col(COL.readingSessions).where("bookId", "==", b.id).count().get(),
      ]);
      return { ...b, _count: { notes: notes.data().count, sessions: sessions.data().count } };
    }),
  );
  return NextResponse.json({ books: withCounts });
}

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });

  const title = typeof b.title === "string" ? b.title.trim() : "";
  if (!title) return NextResponse.json({ error: "title is required." }, { status: 400 });

  const totalPages =
    typeof b.totalPages === "number" && Number.isInteger(b.totalPages) && b.totalPages > 0 ? b.totalPages : null;
  const status =
    typeof b.status === "string" && (STATUSES as readonly string[]).includes(b.status) ? b.status : "WILL_READ";

  const data = {
    ...stamp(),
    title: title.slice(0, 300),
    author: typeof b.author === "string" ? b.author.trim().slice(0, 200) || null : null,
    edition: typeof b.edition === "string" ? b.edition.trim().slice(0, 100) || null : null,
    status,
    totalPages,
    currentPage: 0,
    startedAt: null,
    finishedAt: null,
    rating: null,
  };
  const ref = await col(COL.books).add(data);
  return NextResponse.json({ book: shape(ref.id, data) }, { status: 201 });
}

export const GET = safe(GET_impl);
export const POST = safe(POST_impl);
