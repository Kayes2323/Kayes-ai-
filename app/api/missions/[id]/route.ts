// PATCH /api/missions/:id { title?, note?, status?, progress? }   DELETE /api/missions/:id
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { COL, col, nowIso, readJson, shape, toApi } from "@/lib/db";
import { MISSION_STATUSES, cleanProgress } from "@/lib/missions";

type Ctx = { params: Promise<{ id: string }> };

async function PATCH_impl(req: NextRequest, { params }: Ctx) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;
  const ref = col(COL.missions).doc(id);
  const cur = toApi(await ref.get());
  if (!cur) return NextResponse.json({ error: "Mission not found." }, { status: 404 });
  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const patch: Record<string, unknown> = { updatedAt: nowIso() };
  if (typeof b.title === "string" && b.title.trim()) patch.title = b.title.trim().slice(0, 200);
  if (typeof b.note === "string") patch.note = b.note.trim().slice(0, 2000) || null;
  if ((MISSION_STATUSES as readonly string[]).includes(b.status as string)) {
    patch.status = b.status;
    if (b.status === "DONE") patch.progress = 100;
  }
  const p = cleanProgress(b.progress);
  if (p !== null && patch.progress === undefined) patch.progress = p;
  await ref.set(patch, { merge: true });
  return NextResponse.json({ mission: shape(id, { ...cur, ...patch }) });
}

async function DELETE_impl(req: NextRequest, { params }: Ctx) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { id } = await params;
  await col(COL.missions).doc(id).delete();
  return NextResponse.json({ ok: true });
}

export const PATCH = safe(PATCH_impl);
export const DELETE = safe(DELETE_impl);
