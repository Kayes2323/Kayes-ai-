// Missions = your own goals with a manual status and progress. Nothing here is
// automated or AI-driven: you create them, you move them.
// GET /api/missions?status=IN_PROGRESS  — list (optional status filter)
// POST /api/missions { title, note?, status?, progress? }
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { MISSION_STATUSES, cleanProgress } from "@/lib/missions";
import { COL, col, listAll, readJson, shape, stamp, tokenize } from "@/lib/db";

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const status = req.nextUrl.searchParams.get("status");
  const rows = await listAll(COL.missions, { orderBy: "updatedAt", dir: "desc" });
  const missions = rows.filter((m) => !status || m.status === status).map((m) => shape(m.id, m));
  return NextResponse.json({ missions });
}

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const title = typeof b.title === "string" ? b.title.trim().slice(0, 200) : "";
  if (!title) return NextResponse.json({ error: "title is required." }, { status: 400 });
  const status = (MISSION_STATUSES as readonly string[]).includes(b.status as string) ? (b.status as string) : "QUEUED";
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 2000) || null : null;
  const progress = status === "DONE" ? 100 : (cleanProgress(b.progress) ?? 0);
  const data = { ...stamp(), title, note, status, progress, searchKeywords: tokenize(`${title} ${note ?? ""}`) };
  const ref = await col(COL.missions).add(data);
  return NextResponse.json({ mission: shape(ref.id, data) }, { status: 201 });
}

export const GET = safe(GET_impl);
export const POST = safe(POST_impl);
