// POST /api/telegram — Telegram bot webhook (Vercel serverless).
// Set the webhook once after deploy:
//   https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=https://<vercel-url>/api/telegram
//   (add &secret_token=<TELEGRAM_WEBHOOK_SECRET> if a secret is set — Telegram then
//   sends it back as the X-Telegram-Bot-Api-Secret-Token header on every update.)
//
// Flow: verify secret header (if TELEGRAM_WEBHOOK_SECRET is set) → read
// message.text → save as an inboxEntries document (Firestore) (source TELEGRAM, privacyClass PUBLIC —
// Telegram messages pass through Telegram's servers, so PRIVATE content must
// NEVER come through here) → reply "Saved ✓" via the Telegram Bot API.
//
// Privacy: the message body is NEVER logged beyond its length. No AI calls here.
import { NextRequest, NextResponse } from "next/server";
import { COL, col, shape, stamp, tokenize } from "@/lib/db";

const TELEGRAM_API = "https://api.telegram.org";

async function sendTelegramMessage(chatId: number, text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.error("TELEGRAM_BOT_TOKEN is not set; cannot reply.");
    return;
  }
  try {
    await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
  } catch (err) {
    // Reply failure must not fail the webhook — the entry is already saved.
    console.error("Failed to send Telegram reply:", err instanceof Error ? err.message : err);
  }
}

export async function POST(req: NextRequest) {
  // 1. Verify the webhook secret. Fails CLOSED: with no secret configured the
  // endpoint refuses everything (it writes into the private vault).
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!expectedSecret) {
    return NextResponse.json({ error: "Telegram webhook is not configured." }, { status: 503 });
  }
  if (req.headers.get("x-telegram-bot-api-secret-token") !== expectedSecret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let update: unknown;
  try {
    update = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = (update as Record<string, unknown>)?.message as
    | Record<string, unknown>
    | undefined;
  const chat = message?.chat as Record<string, unknown> | undefined;
  const chatId = typeof chat?.id === "number" ? chat.id : null;

  if (!chatId) {
    return NextResponse.json({ ok: true });
  }

  const text = typeof message?.text === "string" ? message.text.trim() : "";

  if (!text) {
    await sendTelegramMessage(chatId, "Send me text to save it — a thought, a book page, a link. Voice notes come in a later job.");
    return NextResponse.json({ ok: true });
  }

  // Log length only — never the message body.
  console.log(`Telegram capture received: ${text.length} chars from chat ${chatId}.`);

  const raw = text.slice(0, 5000);
  const data = {
    ...stamp(),
    rawText: raw,
    source: "TELEGRAM",
    privacyClass: "PUBLIC",
    entryType: null,
    resolved: false,
    searchKeywords: tokenize(raw),
  };
  const ref = await col(COL.inboxEntries).add(data);
  const entry = shape(ref.id, data);

  await sendTelegramMessage(
    chatId,
    `Saved ✓\n${entry.createdAt}\nType: inbox note (not classified yet — that happens later, never at capture time).`,
  );

  return NextResponse.json({ ok: true });
}
