// PATCH /api/podcasts/[id] — { planStatus?, keyLearnings?, implementPlan? }.
// planStatus: PLANNED | DOING | DONE — this is how Kayes tracks whether the
// lesson from an episode is actually being lived, not just saved.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, readJson, tokenize, toApi } from "@/lib/db";

const PLAN_STATUSES = ["PLANNED", "DOING", "DONE"] as const;

async function PATCH_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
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

  const ref = col(COL.podcasts).doc(id);
  const existing = await ref.get();
  if (!existing.exists) return NextResponse.json({ error: "Podcast not found." }, { status: 404 });
  const merged = { ...(existing.data() as Record<string, unknown>), ...data };
  await ref.update({
    ...data,
    updatedAt: nowIso(),
    searchKeywords: tokenize(merged.show as string, merged.episode as string, merged.keyLearnings as string[]),
  });
  return NextResponse.json({ podcast: toApi(await ref.get()) });
}

export const PATCH = safe(PATCH_impl);
