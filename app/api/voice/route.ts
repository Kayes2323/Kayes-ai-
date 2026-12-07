// POST /api/voice — voice transcription stub (Job 1).
// Local Whisper transcription comes in a later job. Until then this endpoint
// exists so the dashboard / Telegram flow can point at it, and it says so
// plainly instead of pretending to work.
// No cloud transcription, ever — private voice notes stay local by design.
import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Voice transcription (local Whisper) is not configured in Job 1." },
    { status: 501 },
  );
}
