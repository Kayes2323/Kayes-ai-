// PATCH /api/videos/[id] — { title?, channel?, whyMatters?, keyPoints?, tags? }.
// keyPoints is the summary of what was learned from the video.
// The url itself is never changed — the original source must stay intact.
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function cleanStrings(value: unknown, max = 20): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, max);
}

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

  try {
    const video = await prisma.video.update({ where: { id }, data });
    return NextResponse.json({ video });
  } catch {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }
}
