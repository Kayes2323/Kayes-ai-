// GET /api/videos — list videos, newest first. ?q= filters title / channel / tags.
// POST /api/videos — save a video: { url, title, channel?, whyMatters, tags? }.
// The ORIGINAL URL is always kept — a summary may be lost, the source never is.
// Videos are PUBLIC content (a public YouTube link is fine to capture via Telegram too).
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function cleanTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 20);
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const videos = await prisma.video.findMany({
    where: q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { channel: { contains: q, mode: "insensitive" } },
            { tags: { has: q.toLowerCase() } },
          ],
        }
      : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return NextResponse.json({ videos });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const url = typeof b.url === "string" ? b.url.trim() : "";
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const whyMatters = typeof b.whyMatters === "string" ? b.whyMatters.trim() : "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad protocol");
  } catch {
    return NextResponse.json({ error: "url must be a valid http(s) URL." }, { status: 400 });
  }
  if (!title) {
    return NextResponse.json({ error: "title is required." }, { status: 400 });
  }
  if (!whyMatters) {
    return NextResponse.json(
      { error: "whyMatters is required — one line: why must this video never be lost?" },
      { status: 400 },
    );
  }

  try {
    const video = await prisma.video.create({
      data: {
        url,
        title: title.slice(0, 300),
        channel:
          typeof b.channel === "string" ? b.channel.trim().slice(0, 200) || null : null,
        whyMatters: whyMatters.slice(0, 1000),
        tags: cleanTags(b.tags),
      },
    });
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    // P2002 = unique constraint — this URL is already saved.
    if (err instanceof Error && "code" in err && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "This URL is already saved in the library." }, { status: 409 });
    }
    throw err;
  }
}
