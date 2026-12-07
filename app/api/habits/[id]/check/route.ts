// POST /api/habits/[id]/check — log one day: { date?: "YYYY-MM-DD" (today), done }.
// Upsert on (habitId, date) — tapping again the same day corrects the entry,
// it never creates a duplicate. Weekly review reads these rows.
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
  if (typeof b.done !== "boolean") {
    return NextResponse.json({ error: "done (true/false) is required." }, { status: 400 });
  }
  const date = parseDay(b.date);
  if (!date) {
    return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });
  }

  const habit = await prisma.habit.findUnique({ where: { id }, select: { id: true } });
  if (!habit) {
    return NextResponse.json({ error: "Habit not found." }, { status: 404 });
  }

  const check = await prisma.habitCheck.upsert({
    where: { habitId_date: { habitId: id, date } },
    create: { habitId: id, date, done: b.done },
    update: { done: b.done },
  });
  return NextResponse.json({ check });
}
