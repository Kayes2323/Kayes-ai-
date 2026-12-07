// GET /api/podcasts — list episodes, newest first.
// POST /api/podcasts — save an episode:
//   { show, episode, keyLearnings?, implementPlan?, planStatus? }.
//   planStatus: PLANNED | DOING | DONE (defaults to PLANNED).
// Podcasts are PUBLIC content — the show/episode metadata may be summarised
// by a free cloud model later, but Kayes's own implementation plan stays private.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const PLAN_STATUSES = ["PLANNED", "DOING", "DONE"] as const;

function cleanStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 50);
}

export async function GET() {
  const podcasts = await prisma.podcast.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return NextResponse.json({ podcasts });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const show = typeof b.show === "string" ? b.show.trim() : "";
  const episode = typeof b.episode === "string" ? b.episode.trim() : "";
  if (!show || !episode) {
    return NextResponse.json({ error: "show and episode are required." }, { status: 400 });
  }
  const planStatus =
    typeof b.planStatus === "string" && (PLAN_STATUSES as readonly string[]).includes(b.planStatus)
      ? (b.planStatus as (typeof PLAN_STATUSES)[number])
      : "PLANNED";

  const podcast = await prisma.podcast.create({
    data: {
      show: show.slice(0, 300),
      episode: episode.slice(0, 300),
      keyLearnings: cleanStrings(b.keyLearnings),
      implementPlan:
        typeof b.implementPlan === "string" ? b.implementPlan.trim().slice(0, 5000) || null : null,
      planStatus,
    },
  });
  return NextResponse.json({ podcast }, { status: 201 });
}
