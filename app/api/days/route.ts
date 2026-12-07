// GET /api/days — ?date=YYYY-MM-DD for one day, or the 30 most recent days.
// POST /api/days — create or update a day (upsert by date):
//   { date?: "YYYY-MM-DD" (defaults to today), diary?, learnings?, skillsImproved?,
//     pagesRead?, mood?, bookId? }.
// The diary is PRIVATE — dashboard only, never Telegram, never a cloud AI.
// Arrays replace the stored ones (they are the day's full list, not an append).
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

function cleanStrings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 50);
}

export async function GET(req: NextRequest) {
  const dateParam = req.nextUrl.searchParams.get("date");
  if (dateParam) {
    const date = parseDay(dateParam);
    if (!date) {
      return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });
    }
    const day = await prisma.dayEntry.findUnique({
      where: { date },
      include: { book: { select: { id: true, title: true } } },
    });
    return NextResponse.json({ day: day ?? null });
  }
  const days = await prisma.dayEntry.findMany({
    orderBy: { date: "desc" },
    take: 30,
    include: { book: { select: { id: true, title: true } } },
  });
  return NextResponse.json({ days });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const date = parseDay(b.date);
  if (!date) {
    return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });
  }

  const data: Record<string, unknown> = { date };
  if (typeof b.diary === "string") data.diary = b.diary.trim().slice(0, 10000) || null;
  const learnings = cleanStrings(b.learnings);
  if (learnings !== undefined) data.learnings = learnings;
  const skills = cleanStrings(b.skillsImproved);
  if (skills !== undefined) data.skillsImproved = skills;
  if (typeof b.pagesRead === "number" && Number.isInteger(b.pagesRead) && b.pagesRead >= 0) {
    data.pagesRead = b.pagesRead;
  }
  if (typeof b.mood === "string") data.mood = b.mood.trim().slice(0, 50) || null;
  if (typeof b.bookId === "string" && b.bookId.trim()) data.bookId = b.bookId.trim();

  const day = await prisma.dayEntry.upsert({
    where: { date },
    create: data as never,
    update: data as never,
  });
  return NextResponse.json({ day });
}
