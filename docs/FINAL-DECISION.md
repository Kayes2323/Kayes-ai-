# Learning Vault — FINAL DECISION (merged: Muse + ChatGPT, 2026-12-07)

**What it is:** not a notes app — a **Personal Knowledge & Learning System**.
Everything Kayes learns, thinks or wants to do, preserved in seconds and findable forever.

## Capture — two channels, split by privacy (ChatGPT's key decision)
- **Telegram — Quick Capture** (general ideas, public links, book page updates, quick thoughts).
  Telegram messages pass through Telegram's servers, so PRIVATE things never go here.
  Local n8n bot with long polling — no public webhook, no VPS needed.
- **Local Dashboard — Private Capture** (diary, private book notes, sensitive ideas, detailed reflections).
  Straight into local PostgreSQL from the local interface.
- **Voice** — local Whisper transcription only. No cloud transcription, ever.
- **Rule:** save first, clarify later. Never 10 questions at capture time.

## Data model — nothing is a disconnected note
- `InboxEntry` — every capture registers here first, with a **privacy class** (PUBLIC / PRIVATE).
- `Book` (+ `edition` — page numbers change by edition) → `BookNote` (page + note) + `ReadingSession` (date, start page, end page).
- `Video` + `Podcast` — one media idea, separate learning fields; original URL always kept.
- `DayEntry` — one row per day; learnings, skills, pages read, diary, mood — linked to that day's books/videos/habits by relation, never typed twice.
- `Habit` + `HabitCheck` — daily done/missed + streak + weekly review.
- `VaultRelation` — links between ideas, books, videos, podcasts, habits and days.
- `Idea` — text/voice, tags (philosophy, business, IELTS, life).

## Search — three levels
1. **Exact** — book name, page number, URL/title, date, exact word.
2. **Full-text** — PostgreSQL full-text search over notes, diary, learnings, reflections.
3. **Semantic (later)** — local embeddings + pgvector, no paid service. V1 ships without it; exact + full-text must work first.

## Tech — $0, local-first (V2.1 FREE rule)
Next.js (dashboard + API) + PostgreSQL (permanent storage) + n8n (Telegram polling, workflows, reminders)
+ Ollama (local AI) + local Whisper (voice) + pgvector (future semantic search).
Gemini Free / Groq: PUBLIC video/podcast summaries only, never with private notes in the prompt.
Backup: regular encrypted backup on a separate local drive — PC alone is not a backup.

## Daily nudge — 9:30 PM Dhaka (ChatGPT's recommendation)
2–3 minute reflection: what did you learn today? How many pages? Which skill improved?
Most important thought? Which habit did you keep? What to improve tomorrow?
n8n local schedule; if the PC is off, the missed reminder is caught up when it is back on.

## Build jobs — FINAL ORDER (ChatGPT changed Muse's order: Search moves into Job 1)
1. **Capture Inbox + Core Database + Search** — Telegram text capture, local dashboard capture,
   voice pipeline, timestamp + entry type, privacy classification, PostgreSQL, exact + full-text search,
   save confirmation. Acceptance: send something → record in seconds → findable by search at once.
2. **Book Tracker** — library, status, current/total pages, page-wise notes, reading sessions,
   pages read today. Starting book: *The 48 Laws of Power*.
3. **YouTube Video Library** — link, title, channel, thumbnail, why it mattered, summary, tags, original URL.
4. **Daily Learning & Diary** — learning entry, skill log, diary, links to the day's activity, calendar browsing, evening reminder.
5. **Podcast + Habit Tracker** — episode library, key learnings, implementation plans, habit goals, daily log, streak + weekly review.
- No unnecessary AI features, complex animations or extra integrations before these 5 jobs are done.

## REVISED DECISION — 2026-12-07 23:00 (phone-first correction)
**Siddhanto: Neon (cloud Postgres) — Firebase na.**
Kayes phone-e beshi use korbe, PC sobsomoy on thake na — tai local-PC-first plan bodle
cloud-first kora holo. Backend: Next.js (Vercel free) + Prisma 7 + Neon Free Postgres.
- **Keno Neon:** Vault-er pran search + relation (boi-note-din-habit link).
  Postgres-e join + built-in full-text search ache; Firestore-e join nai, search-er jonno
  Algolia ($$) lage. Text note sarajibon-eo 1 GB-er kache jabe na — Neon Free (1 GB,
  100 CU-hour/month, no card) jothesto. 5 min chup thakle ghume jay, phone theke khullei
  koyek second-e jege othe.
- **Keno Firebase na:** Firebase-e offline + realtime valo, kintu Vault-e realtime
  multi-user sync dorkar nai; ar per-read billing + no-search = Vault-er core kaj-ei durbol.
  Vocabrain (students, realtime) Firebase-ei thakbe — hybrid thaklo.
- **Offline capture:** Telegram nijei offline message queue kore — net aslei pathay.
  Tai capture-e offline problem nai.
- **Privacy shotto:** diary/book note ekhon Neoner cloud-e thakbe (encrypted at rest),
  sudhu PC-te na. Firebase-o Google cloud — trust level ek-i. V2.1-er "confidential =
  local only" niyom phone-first bastobotay bodlano holo; eita mene niye egono holo.
- **PC-r kaj:** PC ekhon backup-er jayga — nightly encrypted `pg_dump` Neon theke PC-te
  (3-2-1-er offsite copy-r ulto dik: cloud primary, PC secondary copy).
- **Supabase keno na:** 500 MB, 1 soptaho use na korle pause hoy — Neon-er cheye durbol free tier.

## Next step
Build Job 1 (Capture Inbox + Core Database + Search) for Claude Code.
