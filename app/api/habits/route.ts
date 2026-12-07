// GET /api/habits — list habits with their recent checks and current streak.
// POST /api/habits — create a habit to change:
//   { name, why?, replacement? } — the replacement habit is the "how to change it".
// Streak = consecutive days ending today (or yesterday, if today is not checked yet)
// with done=true. Computed here from HabitCheck — never stored, never stale.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function computeStreak(doneDates: Set<string>): number {
  const today = new Date();
  const cursor = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  // If today is not checked yet, the streak may still be alive from yesterday.
  if (!doneDates.has(dayKey(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (doneDates.has(dayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export async function GET() {
  const habits = await prisma.habit.findMany({
    orderBy: { createdAt: "desc" },
    include: { checks: { orderBy: { date: "desc" }, take: 60 } },
  });
  const today = dayKey(new Date());
  type HabitWithChecks = {
    id: string;
    name: string;
    why: string | null;
    replacement: string | null;
    createdAt: Date;
    checks: { date: Date; done: boolean }[];
  };
  const result = habits.map((h: HabitWithChecks) => {
    const doneDates = new Set<string>(
      h.checks.filter((c) => c.done).map((c) => dayKey(new Date(c.date))),
    );
    return {
      id: h.id,
      name: h.name,
      why: h.why,
      replacement: h.replacement,
      createdAt: h.createdAt,
      streak: computeStreak(doneDates),
      checkedToday: h.checks.some((c) => dayKey(new Date(c.date)) === today),
      todayDone: h.checks.find((c) => dayKey(new Date(c.date)) === today)?.done ?? null,
      recentChecks: h.checks.slice(0, 14),
    };
  });
  return NextResponse.json({ habits: result });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "name is required — the habit to change." }, { status: 400 });
  }
  const habit = await prisma.habit.create({
    data: {
      name: name.slice(0, 300),
      why: typeof b.why === "string" ? b.why.trim().slice(0, 1000) || null : null,
      replacement:
        typeof b.replacement === "string" ? b.replacement.trim().slice(0, 1000) || null : null,
    },
  });
  return NextResponse.json({ habit }, { status: 201 });
}
