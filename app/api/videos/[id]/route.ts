// PATCH /api/videos/[id] — { title?, channel?, whyMatters?, keyPoints?, tags? }.
// keyPoints is the summary of what was learned from the video.
// The url itself is never changed — the original source must stay intact.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, readJson, tokenize, toApi } from "@/lib/db";

function cleanStrings(value: unknown, max = 20): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, max);
}

async function PATCH_impl(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const data: Record<string, unknown> = {};
  if (typeof b.title === "string" && b.title.trim()) data.title = b.title.trim().slice(0, 300);
  if (typeof b.channel === "string") data.channel = b.channel.trim().slice(0, 200) || null;
  if (typeof b.whyMatters === "string" && b.whyMatters.trim()) {
    data.whyMatters = b.whyMatters.trim().slice(0, 1000);
  }
  const keyPoints = cleanStrings(b.keyPoints);
  if (keyPoints !== undefined) data.keyPoints = keyPoints;
  const tags = cleanStrings(b.tags);
  if (tags !== undefined) data.tags = tags.map((t) => t.toLowerCase());
  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "Nothing valid to update (title, channel, whyMatters, keyPoints, tags)." },
      { status: 400 },
    );
  }

  const ref = col(COL.videos).doc(id);
  const existing = await ref.get();
  if (!existing.exists) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  const merged = { ...(existing.data() as Record<string, unknown>), ...data };
  await ref.update({
    ...data,
    updatedAt: nowIso(),
    searchKeywords: tokenize(merged.title as string, merged.channel as string | null, merged.whyMatters as string),
  });
  return NextResponse.json({ video: toApi(await ref.get()) });
}

export const PATCH = safe(PATCH_impl);
