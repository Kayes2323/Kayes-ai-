// GET /api/habits — list habits with their recent checks and current streak.
// POST /api/habits — create a habit to change:
//   { name, why?, replacement? } — the replacement habit is the "how to change it".
// Streak = consecutive days ending today (Dhaka) (or yesterday, if today is not
// checked yet) with done=true. Computed here from habitChecks — never stored, never stale.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, dhakaDay, listAll, listWhereEq, readJson, shape, sortBy, stamp, type Doc } from "@/lib/db";

function computeStreak(doneDates: Set<string>, todayKey: string): number {
  const cursor = new Date(`${todayKey}T00:00:00.000Z`);
  // If today is not checked yet, the streak may still be alive from yesterday.
  if (!doneDates.has(cursor.toISOString().slice(0, 10))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (doneDates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const habits = await listAll(COL.habits, { orderBy: "createdAt", dir: "desc" });
  const today = dhakaDay();
  const result = await Promise.all(
    habits.map(async (h) => {
      const checks = sortBy(await listWhereEq(COL.habitChecks, "habitId", h.id), "date", "desc").slice(0, 60);
      const day = (c: Doc) => String(c.date).slice(0, 10);
      const doneDates = new Set<string>(checks.filter((c) => c.done).map(day));
      const todays = checks.find((c) => day(c) === today);
      return {
        id: h.id,
        name: h.name,
        why: h.why ?? null,
        replacement: h.replacement ?? null,
        createdAt: h.createdAt,
        streak: computeStreak(doneDates, today),
        checkedToday: todays !== undefined,
        todayDone: (todays?.done as boolean | undefined) ?? null,
        recentChecks: checks.slice(0, 14),
      };
    }),
  );
  return NextResponse.json({ habits: result });
}

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (!name) {
    return NextResponse.json({ error: "name is required — the habit to change." }, { status: 400 });
  }
  const data = {
    ...stamp(),
    name: name.slice(0, 300),
    why: typeof b.why === "string" ? b.why.trim().slice(0, 1000) || null : null,
    replacement: typeof b.replacement === "string" ? b.replacement.trim().slice(0, 1000) || null : null,
  };
  const ref = await col(COL.habits).add(data);
  return NextResponse.json({ habit: shape(ref.id, data) }, { status: 201 });
}

export const GET = safe(GET_impl);
export const POST = safe(POST_impl);
