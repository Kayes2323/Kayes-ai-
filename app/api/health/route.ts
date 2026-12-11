// GET /api/health — proves the Firebase backend is live: does a REAL Firestore read
// before answering. Auth: the owner's Firebase ID token OR `Bearer <CRON_SECRET>`
// (so it can be checked with curl without a browser). Returns no data from the vault.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwnerOrCron } from "@/lib/auth";
import { COL, col } from "@/lib/db";
import { FIREBASE_PROJECT_ID } from "@/lib/firebase-admin";

async function GET_impl(req: NextRequest) {
  const denied = await requireOwnerOrCron(req);
  if (denied) return denied;
  try {
    await col(COL.books).limit(1).get(); // real round-trip to Firestore
    return NextResponse.json({ ok: true, backend: "firebase", projectId: FIREBASE_PROJECT_ID });
  } catch (err) {
    console.error("Health check failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, backend: "firebase", error: "Firestore read failed." }, { status: 503 });
  }
}

export const GET = safe(GET_impl);
