// GET /api/nudge — the 9:30 PM Dhaka daily reflection reminder.
// Called by Vercel Cron (vercel.json: "30 15 * * *" — 15:30 UTC = 21:30 Dhaka,
// verified with `date`: 2026-12-07 21:30 +06 == 15:30 UTC).
//
// Guard: CRON_SECRET is REQUIRED (route refuses to run without it). Vercel Cron sends it as
//   Authorization: Bearer <CRON_SECRET>
// and anything else is rejected with 401.
// Fallback if Vercel Hobby ever blocks cron: any free external scheduler
// (e.g. cron-job.org) can GET this URL with the same Bearer header.
//
// Sends the 6 reflection questions from FINAL-DECISION.md to TELEGRAM_CHAT_ID.
// Idempotent-ish: Vercel Cron calls it once a day; a duplicate call within the
// same minute sends twice, so do not call it by hand twice in a row.
import { safe } from "@/lib/safe";
import { NextRequest, NextResponse } from "next/server";

const NUDGE_TEXT = `KAYES AI — Daily Reflection, 9:30 PM
আজকে কী শিখলে? আজকের দিনটা সংক্ষেপে preserve করে রাখি। সব প্রশ্নের উত্তর দেওয়া বাধ্যতামূলক নয়।

1. আজকে নতুন কী শিখেছ?
2. আজকে কত পৃষ্ঠা পড়েছ?
3. কোন skill একটু উন্নত হয়েছে?
4. আজকের সবচেয়ে গুরুত্বপূর্ণ চিন্তা কী?
5. নিজের কোন habit ঠিক রাখতে পেরেছ?
6. আগামীকাল কী improve করতে চাও?

২–৩ মিনিটের reflection। উত্তর voice বা text — যেকোনোভাবে দেওয়া যাবে।`;

async function GET_impl(req: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  // Fail closed: without CRON_SECRET anyone could trigger Telegram messages.
  if (!expectedSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not set." }, { status: 500 });
  }
  const auth = req.headers.get("authorization") ?? "";
  if (auth !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must both be set." },
      { status: 500 },
    );
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: NUDGE_TEXT }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error("Nudge send failed:", res.status, detail.slice(0, 200));
    return NextResponse.json({ error: "Failed to send the nudge via Telegram." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, sentAt: new Date().toISOString() });
}

export const GET = safe(GET_impl);
