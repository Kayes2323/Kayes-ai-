# Learning Vault — Jobs 2–5 Build Report

**Date:** 2026-12-07. **Base:** full copy of the live Job 1 app (`job1/`) + Jobs 2–5.
**Target:** the SAME Vercel project, https://kayes-ai.vercel.app. No new project, no new repo.

## Files in this pack (full app copy + new jobs)

**Unchanged from Job 1** (copied verbatim): `package.json`, `package-lock.json`,
`tsconfig.json`, `prisma.config.ts`, `prisma/schema.prisma`, `lib/prisma.ts`,
`app/layout.tsx`, `app/api/capture/route.ts`, `app/api/telegram/route.ts`,
`app/api/voice/route.ts` (501 stub).

**Changed:**
- `app/page.tsx` — nav links to /books, /videos, /days, /podcasts, /habits;
  search results now render `videos` and `podcasts` groups.
- `app/api/search/route.ts` — added full-text search over Video
  (title/channel/whyMatters) and Podcast (show/episode/keyLearnings) plus exact
  video-title match; groups `videos` and `podcasts` added to the response.
  All raw SQL stays parameterized (q is a bound parameter, never interpolated).
- `.env.example` — added `TELEGRAM_CHAT_ID` and `CRON_SECRET` (placeholders only).
- `vercel.json` — NEW: cron `/api/nudge` at `30 15 * * *`.

**New — Job 2 Book Tracker:**
- `app/api/books/route.ts` — GET list (with note/session counts), POST create
  (title/author/edition/totalPages/status).
- `app/api/books/[id]/route.ts` — GET book + notes + sessions + pagesToday;
  PATCH currentPage/status/rating/dates.
- `app/api/books/[id]/notes/route.ts` — POST page-wise note; moves currentPage forward.
- `app/api/books/[id]/sessions/route.ts` — POST session; pagesRead computed.
- `app/books/page.tsx` — add book, progress bars, detail view, note + session forms.

**New — Job 3 Video Library:**
- `app/api/videos/route.ts` — GET list/search (title/channel/tag), POST save
  (URL validated, duplicate URL → 409).
- `app/api/videos/[id]/route.ts` — PATCH title/channel/whyMatters/keyPoints/tags.
- `app/videos/page.tsx` — save form, search box, tag filter chips, original URL always shown.

**New — Job 4 Daily Learning & Diary:**
- `app/api/days/route.ts` — GET one day / recent 30, POST upsert by date
  (learnings, skillsImproved, pagesRead, diary, mood, bookId).
- `app/api/nudge/route.ts` — GET, Vercel Cron → Telegram reflection message
  (the 6 questions from FINAL-DECISION.md). Guarded by CRON_SECRET Bearer header
  when the secret is set.
- `app/days/page.tsx` — today's form (pre-filled from the saved day) + past days list.
- `vercel.json` cron: `"30 15 * * *"` = 15:30 UTC = **21:30 Dhaka**.
  Verified with `date`: 2026-12-07 21:30 +06 == 15:30 UTC.
  CORRECTION: the brief suggested `30 16 * * *` — that is 22:30 Dhaka, WRONG.
  The pack uses `30 15 * * *`.

**New — Job 5 Podcast + Habit:**
- `app/api/podcasts/route.ts` — GET list, POST episode (show/episode/keyLearnings/
  implementPlan/planStatus).
- `app/api/podcasts/[id]/route.ts` — PATCH planStatus (PLANNED/DOING/DONE).
- `app/api/habits/route.ts` — GET list with computed streaks + today status;
  POST create habit (name/why/replacement).
- `app/api/habits/[id]/check/route.ts` — POST upsert daily done/missed check.
- `app/podcasts/page.tsx`, `app/habits/page.tsx` — forms + status buttons + streak display.

**Docs:**
- `README.md` — what changed, deploy steps, acceptance tests, known gaps.
- `CLAUDE-PROMPT.md` — copy-paste prompt for Claude Code (files, commands, checks, do-nots).

## Schema — NO migration needed

No field or model was added. Jobs 2–5 use existing models (Book, BookNote,
ReadingSession, Video, Podcast, DayEntry, Habit, HabitCheck). Only
`npx prisma generate` is needed on deploy. Field names verified against the real
schema: `BookNote.text` (NOT `.note`), `DayEntry` (NO `DailyPage` model exists),
`Video.whyMatters`, `Podcast.implementPlan` / `planStatus`.

Note: the `Video` model has NO `summary` field — keyPoints is the summary.
No field was added to keep the migration-free promise.

## Verification done

- `npm install --ignore-scripts` succeeded (first attempt was interrupted by a
  service restart mid-install; a second run completed). `node_modules` removed
  afterwards to keep the pack clean.
- `npx tsc --noEmit`: exactly ONE error remains —
  `Cannot find module '../generated/prisma'` in `lib/prisma.ts`. Expected: the
  generated client only exists after `prisma generate`. Two real type errors
  found in the new code (implicit `any` in reduce/map callbacks) were fixed;
  after the fix no other error remains.
- Cron conversion verified with the `date` command (see above).
- Zip verified: file list checked, no secrets (grep for real token/password
  values — only placeholder names in `.env.example`).

## Could NOT verify (stated plainly)

- `prisma generate` fails on this VM: with a dummy DATABASE_URL set it aborts
  with `ECONNRESET` reaching the Prisma engine-download host
  (`binaries.prisma.sh` unreachable from this VM — same limitation as Job 1).
  First `prisma generate` must run on Claude's machine / Kayes's PC with a real
  Neon DATABASE_URL. Without it, `next build` cannot run here either.
- No Neon DB was touched, no Telegram bot message was sent, nothing was deployed,
  no accounts created. The nudge was NOT test-fired (it needs the real
  TELEGRAM_CHAT_ID + TELEGRAM_BOT_TOKEN, which Kayes gives Claude directly).

## Known gaps (later jobs, not this pack)

- Voice transcription still the 501 stub (local Whisper later).
- Semantic search (pgvector) still later; search is exact + full-text only.
- No auth yet (same known gap as Job 1).
- Day boundaries (pages-today, streaks) use UTC, not Dhaka — fine for one user.
- Vercel Hobby cron: if the plan refuses the cron, use a free external scheduler
  (cron-job.org) hitting `/api/nudge` with the Bearer secret — documented in README.
