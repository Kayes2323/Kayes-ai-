# KAYES AI — Learning Vault, Job 1

**Job 1: Capture Inbox + Core Database + Search.**
Acceptance: send something → record created in seconds → findable by search at once.

Stack (REVISED DECISION, 2026-12-07 — phone-first): **Next.js App Router +
Prisma 7 + Neon Free Postgres (cloud) + Vercel free hosting. $0 total, no card,
no paid fallback.** Kayes uses this mostly on his phone; his PC is not always
on, so local-PC-first was dropped. See `docs/FINAL-DECISION.md` (REVISED DECISION).

## What Job 1 does

| Route / file | What it does |
|---|---|
| `POST /api/capture` | Saves one InboxEntry. Body `{ text, source?, privacyClass?, entryType? }`. Validates text (non-empty, max 5000 chars). Returns the entry with id + createdAt. |
| `GET /api/search?q=...` | Level 1 exact (book title / page number) + Level 2 Postgres full-text (`plainto_tsquery`, parameterized) over inbox, book notes, diary, ideas. Returns grouped results with a `level` label. |
| `POST /api/telegram` | Telegram bot webhook. Verifies `X-Telegram-Bot-Api-Secret-Token` if a secret is set. Saves `message.text` as PUBLIC inbox entry, replies "Saved ✓". Never logs the message body beyond its length. |
| `POST /api/voice` | Stub — returns 501. Local Whisper transcription comes in a later job. |
| `app/page.tsx` | Minimal dashboard: PRIVATE capture box + search box. Blue/Teal/Amber from the design tokens. |
| `prisma/schema.prisma` | Full Vault schema (Book, BookNote, ReadingSession, Video, Podcast, Idea, DayEntry, Habit, HabitCheck, InboxEntry, VaultRelation). Prisma 7 format — no `url` in datasource. |
| `lib/prisma.ts` | Singleton PrismaClient with `@prisma/adapter-pg` (required in Prisma 7 for Postgres). |

No AI calls anywhere in Job 1. Private content is never sent to any cloud AI.

## Setup — in order

1. **Neon (free, no card).** Create a project at neon.com → create a database
   (e.g. `kayes_ai`) → copy the **pooled** connection string (enable pooling in
   the dashboard). That is your `DATABASE_URL`. Free tier: 1 GB storage,
   100 CU-hours/month per project.
2. **Install.** `cp .env.example .env.local`, fill in `DATABASE_URL`, then:
   `npm install` (postinstall runs `prisma generate`).
3. **Migrate.** `npx prisma migrate dev --name job1_init` — creates all tables
   in Neon. (Use the direct/non-pooled connection string for this step if the
   pooled one complains; switch back to pooled for the app.)
4. **Telegram bot.** In Telegram, message **@BotFather** → `/newbot` → copy the
   token into `TELEGRAM_BOT_TOKEN`. Optionally generate a webhook secret:
   `openssl rand -hex 32` → `TELEGRAM_WEBHOOK_SECRET`.
5. **Deploy to Vercel.** `vercel` (or import the repo in the Vercel dashboard).
   Set the same env vars in Project Settings → Environment Variables:
   `DATABASE_URL` (pooled), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`.
6. **Set the Telegram webhook** (replace `<token>`, `<vercel-url>`, `<secret>`):
   `https://api.telegram.org/bot<token>/setWebhook?url=https://<vercel-url>/api/telegram&secret_token=<secret>`
   (omit `&secret_token=...` if no secret is set).
7. **Test — the acceptance test.**
   - Send a Telegram message to the bot, e.g. `48 Laws page 112 — perception beats reality`.
     The bot must reply "Saved ✓" within seconds.
   - Open `https://<vercel-url>`, search `perception` — the message must appear
     under "Inbox captures" at once. Search `112` — it must match by page number
     once a book note exists on that page.
   - Save a note from the dashboard capture box (PRIVATE), search for a word
     from it — it must appear too.

## Known gaps (later jobs — do not "fix" silently inside Job 1)

1. **No auth yet.** Anyone who finds the Vercel URL can POST to `/api/capture`.
   First hardening step before sharing the URL: require a shared-secret header
   (e.g. `x-vault-key: <VAULT_API_KEY>`) on `/api/capture` and the dashboard.
2. **No voice transcription.** `/api/voice` returns 501. Local Whisper later.
3. **No semantic search.** Levels 1 (exact) + 2 (full-text) only; pgvector later.
4. **No classification.** Inbox entries stay `resolved: false` until a later job
   sorts them into Book/Video/Podcast/Idea/Day/Habit. Capture first, classify later.
5. **No daily nudge / reminder yet** (9:30 PM Dhaka — Job 4).
6. **Backup:** Neon Free has a 6-hour restore window only. Nightly encrypted
   `pg_dump` from Neon to Kayes's PC is a separate setup step — not in this pack.

## For Claude Code (continuing this build)

- Keep Prisma pinned to major version 7 (`^7.0.0`). Never use `latest` (v8 is
  now latest and works differently).
- Keep the schema in Prisma 7 format: generator `provider = "prisma-client"`,
  datasource has no `url` — it lives in `prisma.config.ts`.
- Never put a real `DATABASE_URL`, bot token or secret in the repo. `.env.local`
  is git-ignored.
- Next job after this one: Job 2 — Book Tracker.
