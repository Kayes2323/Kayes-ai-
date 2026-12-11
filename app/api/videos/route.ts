// GET /api/videos — list videos, newest first. ?q= filters title / channel / tags.
// POST /api/videos — save a video: { url, title, channel?, whyMatters, tags? }.
// The ORIGINAL URL is always kept — a summary may be lost, the source never is.
// Videos are PUBLIC content (a public YouTube link is fine to capture via Telegram too).
// Duplicate URLs: the document id is a hash of the URL and the write uses create(),
// so "already saved" is an atomic conflict -> HTTP 409 (no read-then-write race).
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, isAlreadyExists, listAll, readJson, shape, stamp, tokenize, urlDocId } from "@/lib/db";

function cleanTags(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 20);
}

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const q = req.nextUrl.searchParams.get("q")?.trim().toLowerCase() ?? "";
  const all = await listAll(COL.videos, { orderBy: "createdAt", dir: "desc", limit: 500 });
  const videos = (
    q
      ? all.filter(
          (v) =>
            String(v.title ?? "").toLowerCase().includes(q) ||
            String(v.channel ?? "").toLowerCase().includes(q) ||
            ((v.tags as string[] | undefined) ?? []).includes(q),
        )
      : all
  ).slice(0, 100);
  return NextResponse.json({ videos });
}

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;

  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const url = typeof b.url === "string" ? b.url.trim() : "";
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const whyMatters = typeof b.whyMatters === "string" ? b.whyMatters.trim() : "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("bad protocol");
  } catch {
    return NextResponse.json({ error: "url must be a valid http(s) URL." }, { status: 400 });
  }
  if (!title) return NextResponse.json({ error: "title is required." }, { status: 400 });
  if (!whyMatters) {
    return NextResponse.json(
      { error: "whyMatters is required — one line: why must this video never be lost?" },
      { status: 400 },
    );
  }

  const channel = typeof b.channel === "string" ? b.channel.trim().slice(0, 200) || null : null;
  const data = {
    ...stamp(),
    url,
    title: title.slice(0, 300),
    channel,
    whyMatters: whyMatters.slice(0, 1000),
    keyPoints: [] as string[],
    tags: cleanTags(b.tags),
    watchedAt: null,
    searchKeywords: tokenize(title, channel, whyMatters),
  };
  const ref = col(COL.videos).doc(urlDocId(url));
  try {
    await ref.create(data);
  } catch (err) {
    if (isAlreadyExists(err)) {
      return NextResponse.json({ error: "This URL is already saved in the library." }, { status: 409 });
    }
    throw err;
  }
  return NextResponse.json({ video: shape(ref.id, data) }, { status: 201 });
}

export const GET = safe(GET_impl);
export const POST = safe(POST_impl);
