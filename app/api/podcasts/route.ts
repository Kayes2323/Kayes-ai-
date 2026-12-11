// GET /api/podcasts — list episodes, newest first.
// POST /api/podcasts — save an episode:
//   { show, episode, keyLearnings?, implementPlan?, planStatus? }.
//   planStatus: PLANNED | DOING | DONE (defaults to PLANNED).
// Podcasts are PUBLIC content — the show/episode metadata may be summarised
// by a free cloud model later, but Kayes's own implementation plan stays private.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, listAll, readJson, shape, stamp, tokenize } from "@/lib/db";

const PLAN_STATUSES = ["PLANNED", "DOING", "DONE"] as const;

function cleanStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 50);
}

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const podcasts = await listAll(COL.podcasts, { orderBy: "createdAt", dir: "desc", limit: 100 });
  return NextResponse.json({ podcasts });
}

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const show = typeof b.show === "string" ? b.show.trim() : "";
  const episode = typeof b.episode === "string" ? b.episode.trim() : "";
  if (!show || !episode) {
    return NextResponse.json({ error: "show and episode are required." }, { status: 400 });
  }
  const planStatus =
    typeof b.planStatus === "string" && (PLAN_STATUSES as readonly string[]).includes(b.planStatus)
      ? b.planStatus
      : "PLANNED";
  const keyLearnings = cleanStrings(b.keyLearnings);
  const data = {
    ...stamp(),
    show: show.slice(0, 300),
    episode: episode.slice(0, 300),
    keyLearnings,
    implementPlan: typeof b.implementPlan === "string" ? b.implementPlan.trim().slice(0, 5000) || null : null,
    planStatus,
    listenedAt: null,
    searchKeywords: tokenize(show, episode, keyLearnings),
  };
  const ref = await col(COL.podcasts).add(data);
  return NextResponse.json({ podcast: shape(ref.id, data) }, { status: 201 });
}

export const GET = safe(GET_impl);
export const POST = safe(POST_impl);
