// POST /api/ai/digest — summarize recent PUBLIC captures (Telegram) into a short digest.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { SYSTEM_PROMPT, generate, publicNotes, dailyLimit } from "@/lib/ai";
import { aiErrorResponse } from "@/lib/ai-http";

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const notes = await publicNotes("", 20);
    if (!notes.length) {
      return NextResponse.json({ error: "No public captures yet. Send something to the Telegram bot first.", code: "empty" }, { status: 404 });
    }
    const prompt = "Summarize these public captures into 3-6 short bullets: themes, anything to act on, anything to revisit.\n\n" +
      notes.map((n, i) => `${i + 1}. ${n}`).join("\n");
    const { text, used } = await generate(SYSTEM_PROMPT, [{ role: "user", text: prompt }]);
    return NextResponse.json({ digest: text, count: notes.length, usedToday: used, dailyLimit: dailyLimit() });
  } catch (e) {
    return aiErrorResponse(e);
  }
}

export const POST = safe(POST_impl);
