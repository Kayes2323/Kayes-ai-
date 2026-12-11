// POST /api/voice — voice transcription stub (Job 1).
// Local Whisper transcription comes in a later job. Until then this endpoint
// exists so the dashboard / Telegram flow can point at it, and it says so
// plainly instead of pretending to work.
// No cloud transcription, ever — private voice notes stay local by design.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  return NextResponse.json(
    { error: "Voice transcription (local Whisper) is not configured in Job 1." },
    { status: 501 },
  );
}

export const POST = safe(POST_impl);
