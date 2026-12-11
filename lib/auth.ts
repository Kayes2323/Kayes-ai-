// Owner-only guard for API routes. Single-user app: the only caller allowed is Kayes,
// proven by a Firebase ID token (Authorization: Bearer <idToken>) whose verified
// email equals NEXT_PUBLIC_OWNER_EMAIL. Fails CLOSED: no owner email configured = deny.
import { NextRequest, NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebase-admin";

export function ownerEmail(): string {
  return (process.env.NEXT_PUBLIC_OWNER_EMAIL ?? "").trim().toLowerCase();
}

function bearer(req: NextRequest): string {
  const h = req.headers.get("authorization") ?? "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() : "";
}

/** Returns null when the caller is the verified owner, otherwise a ready 401/403/500 response. */
export async function requireOwner(req: NextRequest): Promise<NextResponse | null> {
  const owner = ownerEmail();
  if (!owner) {
    return NextResponse.json({ error: "NEXT_PUBLIC_OWNER_EMAIL is not set; refusing all requests." }, { status: 500 });
  }
  const token = bearer(req);
  if (!token) return NextResponse.json({ error: "Sign-in required." }, { status: 401 });
  try {
    const decoded = await adminAuth().verifyIdToken(token);
    if (decoded.email_verified !== true || (decoded.email ?? "").toLowerCase() !== owner) {
      return NextResponse.json({ error: "This account is not allowed." }, { status: 403 });
    }
    return null;
  } catch (e) {
    // Real reason (bad service-account key, cert fetch, wrong project, expired token…) goes to the log
    // and to the caller so a misconfiguration is diagnosable. Never includes the token itself.
    const reason = (e instanceof Error ? e.message : String(e)).replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[token]").slice(0, 200);
    console.error("[auth] verifyIdToken failed:", reason);
    return NextResponse.json({ error: `Invalid or expired sign-in. (${reason})` }, { status: 401 });
  }
}

/** For cron-called routes: `Authorization: Bearer <CRON_SECRET>`. Fails closed when unset. */
export function checkCronSecret(req: NextRequest): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 500 });
  if (req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}

/** Owner token OR cron secret (health check, briefing view). */
export async function requireOwnerOrCron(req: NextRequest): Promise<NextResponse | null> {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") === `Bearer ${secret}`) return null;
  return requireOwner(req);
}
