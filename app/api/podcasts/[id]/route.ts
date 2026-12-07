// PATCH /api/podcasts/[id] — { planStatus?, keyLearnings?, implementPlan? }.
// planStatus: PLANNED | DOING | DONE — this is how Kayes tracks whether the
// lesson from an episode is actually being lived, not just saved.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const PLAN_STATUSES = ["PLANNED", "DOING", "DONE"] as const;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  if (typeof b.planStatus === "string" && (PLAN_STATUSES as readonly string[]).includes(b.planStatus)) {
    data.planStatus = b.planStatus;
  }
  if (typeof b.implementPlan === "string") {
    data.implementPlan = b.implementPlan.trim().slice(0, 5000) || null;
  }
  if (Array.isArray(b.keyLearnings)) {
    data.keyLearnings = b.keyLearnings
      .filter((t): t is string => typeof t === "string")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 50);
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "Nothing valid to update (planStatus, keyLearnings, implementPlan)." },
      { status: 400 },
    );
  }

  try {
    const podcast = await prisma.podcast.update({ where: { id }, data });
    return NextResponse.json({ podcast });
  } catch {
    return NextResponse.json({ error: "Podcast not found." }, { status: 404 });
  }
}
