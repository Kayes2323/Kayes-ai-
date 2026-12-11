// GET /api/ai/status — is AI connected, which model, today's usage. No secrets returned.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { aiConfigured, aiModel, dailyLimit, usedToday } from "@/lib/ai";

async function GET_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  return NextResponse.json({
    configured: aiConfigured(),
    model: aiModel(),
    usedToday: await usedToday(),
    dailyLimit: dailyLimit(),
    sees: "Only what you type here and PUBLIC (Telegram) captures. Never diary or private notes.",
  });
}

export const GET = safe(GET_impl);
