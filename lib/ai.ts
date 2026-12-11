// Gemini (FREE tier) wrapper. Hard rules, enforced here and not just in the UI:
//  * $0: free-tier key only. Quota exhausted (or optional cap hit) => the request is
//    refused with a clear message. There is NO fallback to any paid model or key.
//  * Privacy: Google may use free-tier traffic to improve its products, so the
//    only things ever sent are (a) text the owner types into the chat and
//    (b) inboxEntries with privacyClass === "PUBLIC". Diary, book notes, ideas,
//    PRIVATE inbox entries and everything else never reach this module.
//  * The API key lives only in the GEMINI_API_KEY env var; it is never logged.
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";
import { COL, dhakaDay, listAll, tokenize } from "@/lib/db";

export type AiErrorCode = "not_configured" | "daily_limit" | "quota" | "upstream";

export class AiError extends Error {
  constructor(public code: AiErrorCode, message: string) {
    super(message);
  }
}

const apiKey = () => process.env.GEMINI_API_KEY || process.env.kayesai || "";
export const aiConfigured = () => Boolean(apiKey());
export const aiModel = () => process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const apiBase = () => process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta";
// No app-side cap by default (0/unset = unlimited). Gemini's own free quota still applies:
// when it runs out the request is refused with a 429 message. Set AI_DAILY_LIMIT=N to add a cap.
export const dailyLimit = (): number | null => {
  const n = Number(process.env.AI_DAILY_LIMIT);
  return Number.isFinite(n) && n > 0 ? n : null;
};

export type Turn = { role: "user" | "model"; text: string };

const usageRef = () => adminDb().collection("aiUsage").doc(dhakaDay());

export async function usedToday(): Promise<number> {
  const s = await usageRef().get();
  return (s.data()?.count as number | undefined) ?? 0;
}

/** Reserve one call from today's own cap (kept below the free quota). */
async function reserve(): Promise<number> {
  return adminDb().runTransaction(async (tx) => {
    const ref = usageRef();
    const cur = ((await tx.get(ref)).data()?.count as number | undefined) ?? 0;
    const cap = dailyLimit();
    if (cap !== null && cur >= cap) {
      throw new AiError("daily_limit", `Daily AI limit reached (${cap}). It resets at midnight Dhaka time.`);
    }
    tx.set(ref, { count: cur + 1, updatedAt: new Date().toISOString() }, { merge: true });
    return cur + 1;
  });
}
const refund = () => usageRef().set({ count: FieldValue.increment(-1) }, { merge: true }).catch(() => {});

export async function generate(system: string, turns: Turn[]): Promise<{ text: string; used: number }> {
  const key = apiKey();
  if (!key) throw new AiError("not_configured", "AI is not connected yet (GEMINI_API_KEY is not set).");
  const used = await reserve();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 25_000);
  try {
    const res = await fetch(`${apiBase()}/models/${encodeURIComponent(aiModel())}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
        generationConfig: { maxOutputTokens: 900, temperature: 0.4 },
      }),
      signal: ctrl.signal,
    });
    if (res.status === 429) {
      await refund();
      throw new AiError("quota", "Free AI quota is used up for now. Try again later. There is no paid fallback.");
    }
    if (!res.ok) {
      await refund();
      console.error("Gemini upstream status:", res.status); // status only: never the key or the prompt
      throw new AiError("upstream", "The AI service could not answer right now. Try again in a moment.");
    }
    const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
    if (!text) {
      await refund();
      throw new AiError("upstream", "The AI returned an empty answer. Try rephrasing.");
    }
    return { text, used };
  } catch (e) {
    if (e instanceof AiError) throw e;
    await refund();
    throw new AiError("upstream", "The AI service could not be reached. Try again in a moment.");
  } finally {
    clearTimeout(timer);
  }
}

/** PUBLIC inbox entries only (Telegram capture). Optionally ranked by overlap with a query. */
export async function publicNotes(query = "", max = 12): Promise<string[]> {
  const rows = await listAll(COL.inboxEntries, { orderBy: "createdAt", dir: "desc", limit: 200 });
  const pub = rows.filter((r) => r.privacyClass === "PUBLIC");
  const q = new Set(tokenize(query));
  const scored = pub.map((r, i) => {
    const words = tokenize(String(r.rawText));
    const hits = q.size ? words.filter((w) => q.has(w)).length : 0;
    return { text: String(r.rawText).slice(0, 500), score: hits * 1000 - i };
  });
  scored.sort((a, b) => b.score - a.score);
  const out: string[] = [];
  let total = 0;
  for (const s of scored.slice(0, max)) {
    if (total + s.text.length > 8000) break;
    out.push(s.text);
    total += s.text.length;
  }
  return out;
}

export const SYSTEM_PROMPT =
  "You are the assistant inside KAYES AI, a personal learning vault. Be concise and practical. " +
  "Reply in the same language the user writes (Bangla or English). " +
  "If public notes are provided, use them only when relevant and say so; never invent notes or facts. " +
  "You cannot see the user's diary or private notes, and must not ask for them.";
