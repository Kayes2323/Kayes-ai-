// GET /api/stats — Knowledge Library counts (owner only). Uses Firestore count()
// aggregations: one cheap read per collection, no documents downloaded.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, dhakaDay } from "@/lib/db";
import { MISSION_STATUSES } from "@/lib/missions";

async function count(name: (typeof COL)[keyof typeof COL]): Promise<number> {
  return (await col(name).count().get()).data().count;
}

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const [books, notes, videos, diary, podcasts, habits, missions] = await Promise.all([
      count(COL.books), count(COL.bookNotes), count(COL.videos), count(COL.dayEntries),
      count(COL.podcasts), count(COL.habits), count(COL.missions),
    ]);
    // Last 7 Dhaka days of activity: captures + book notes + diary entries + habit checks done.
    const days: string[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(`${dhakaDay()}T00:00:00.000Z`);
      d.setUTCDate(d.getUTCDate() - i);
      days.push(d.toISOString().slice(0, 10));
    }
    const sinceIso = new Date(`${days[0]}T00:00:00+06:00`).toISOString();
    const tally: Record<string, number> = Object.fromEntries(days.map((d) => [d, 0]));
    const bump = (iso: unknown) => {
      if (typeof iso !== "string") return;
      const key = new Date(new Date(iso).getTime() + 6 * 3600_000).toISOString().slice(0, 10); // Dhaka day
      if (key in tally) tally[key] += 1;
    };
    const [inbox, bnotes, checks] = await Promise.all([
      col(COL.inboxEntries).where("createdAt", ">=", sinceIso).get(),
      col(COL.bookNotes).where("createdAt", ">=", sinceIso).get(),
      col(COL.habitChecks).where("createdAt", ">=", sinceIso).get(),
    ]);
    inbox.forEach((d) => bump(d.data().createdAt));
    bnotes.forEach((d) => bump(d.data().createdAt));
    checks.forEach((d) => { if (d.data().done) bump(d.data().createdAt); });
    const week = days.map((d) => ({ date: d, n: tally[d] }));

    const missionStatus: Record<string, number> = {};
    await Promise.all(MISSION_STATUSES.map(async (st) => {
      missionStatus[st] = (await col(COL.missions).where("status", "==", st).count().get()).data().count;
    }));
    return NextResponse.json({ stats: { books, notes, videos, diary, podcasts, habits, missions }, week, missionStatus });
  } catch (err) {
    console.error("stats failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not read stats." }, { status: 500 });
  }
}

export const GET = safe(GET_impl);
