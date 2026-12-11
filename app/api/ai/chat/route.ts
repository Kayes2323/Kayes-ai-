// POST /api/ai/chat { message, history?: [{role,text}], usePublicNotes?: boolean }
// Stateless: nothing from the conversation is stored. See lib/ai.ts for the privacy rules.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { readJson } from "@/lib/db";
import { SYSTEM_PROMPT, generate, publicNotes, dailyLimit, type Turn } from "@/lib/ai";
import { aiErrorResponse } from "@/lib/ai-http";

async function POST_impl(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await readJson(req);
  if (!b) return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  const message = typeof b.message === "string" ? b.message.trim().slice(0, 2000) : "";
  if (!message) return NextResponse.json({ error: "message is required." }, { status: 400 });

  const history: Turn[] = (Array.isArray(b.history) ? b.history : [])
    .filter((t): t is { role: "user" | "model"; text: string } =>
      !!t && (t.role === "user" || t.role === "model") && typeof t.text === "string")
    .slice(-10)
    .map((t) => ({ role: t.role, text: t.text.slice(0, 2000) }));

  try {
    let system = SYSTEM_PROMPT;
    let sources = 0;
    if (b.usePublicNotes === true) {
      const notes = await publicNotes(message);
      sources = notes.length;
      if (notes.length) system += "\n\nPUBLIC notes from the user's vault:\n" + notes.map((n, i) => `${i + 1}. ${n}`).join("\n");
    }
    const { text, used } = await generate(system, [...history, { role: "user", text: message }]);
    return NextResponse.json({ reply: text, sources, usedToday: used, dailyLimit: dailyLimit() });
  } catch (e) {
    return aiErrorResponse(e);
  }
}

export const POST = safe(POST_impl);
