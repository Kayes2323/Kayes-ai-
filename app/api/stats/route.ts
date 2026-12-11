// GET /api/stats — Knowledge Library counts (owner only). Uses Firestore count()
// aggregations: one cheap read per collection, no documents downloaded.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col } from "@/lib/db";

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
    return NextResponse.json({ stats: { books, notes, videos, diary, podcasts, habits, missions } });
  } catch (err) {
    console.error("stats failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Could not read stats." }, { status: 500 });
  }
}

export const GET = safe(GET_impl);
