// POST /api/habits/[id]/check — log one day: { date?: "YYYY-MM-DD" (today, Dhaka), done }.
// Upsert on (habitId, date) — the check document id is `${habitId}_${date}`, so
// tapping again the same day corrects the entry, it never creates a duplicate.
// Weekly review reads these rows.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, parseDay, readJson, shape, stamp } from "@/lib/db";

async function POST_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  if (typeof b.done !== "boolean") {
    return NextResponse.json({ error: "done (true/false) is required." }, { status: 400 });
  }
  const date = parseDay(b.date);
  if (!date) return NextResponse.json({ error: "date must be YYYY-MM-DD." }, { status: 400 });

  const habit = await col(COL.habits).doc(id).get();
  if (!habit.exists) return NextResponse.json({ error: "Habit not found." }, { status: 404 });

  const ref = col(COL.habitChecks).doc(`${id}_${date}`);
  const prev = await ref.get();
  const data = prev.exists
    ? { ...(prev.data() as Record<string, unknown>), done: b.done, updatedAt: nowIso() }
    : { ...stamp(), habitId: id, date, done: b.done };
  await ref.set(data);
  return NextResponse.json({ check: shape(ref.id, data) });
}

export const POST = safe(POST_impl);
