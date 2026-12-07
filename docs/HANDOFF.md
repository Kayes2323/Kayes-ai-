# KAYES AI / SENAPATI — handoff (2026-12-07)

Condensed from the Kayes ⇄ Muse ⇄ ChatGPT planning sessions. Personal details are intentionally omitted (public repo).

## Vision
Kayes's personal "Senapati" agent: a command center that knows him, remembers, plans, executes within approval limits, and reports honestly. Build less, integrate intelligently; three proofs matter: it remembers, completes a real mission safely, and improves from experience.

## Plan history (all decided; only execute)
- **V1**: Personal AI OS; memory, missions, L0–L3 approvals, kill switch.
- **V2**: pillars Hermes (memory/skills), Rakazo (sandbox/approvals), OpenClaw (gateway reference only), OpenJarvis (local-first routing), under own Next.js + Postgres "Commander". LangGraph not mandatory.
- **V2.1 FREE**: $0/month. n8n CE (localhost), Ollama, Gemini Flash Free (public data only, internal cap 15/day), Groq (20/day), Apps Script, Telegram Bot API. Confidential data local only. First five $0 jobs: daily briefing, email triage + drafts (never auto-send), public research, freelance follow-up, Korea application monitor; IELTS coach after.
- **Design**: Material Design 3 principles, shadcn/ui + Tailwind v4, OKLCH palette. Light Blue #2457C5 / Teal #0F766E / Amber #F4B740; dark bg #0B1220 (use light tints for text on dark). Inter + Noto Sans Bengali. WCAG 2.2 AA.
- **Backend**: hybrid. Vocabrain = Firebase. Vault/KAYES AI = own backend. Originally local-PC Postgres, **changed to Neon + Vercel** because Kayes uses the phone most and the PC is often off.
- **Mascot**: v4 anchor is FINAL (see CLAUDE.md). Assets live outside this repo; original photos never in repo.
- **Learning Vault (Jobs 1–5)**: capture inbox + core DB + search → book tracker → video library → daily learning/diary → podcast + habit tracker. See `docs/FINAL-DECISION.md`.

## Current state
- Repo: Job 1 + Jobs 2–5 code, tsc clean, `next build` passes.
- Vercel project `kayes-ai` linked to this repo; production branch = `claude/wonderful-galileo-l915k2`. URL: https://kayes-ai.vercel.app
- **The live site has no database yet.** Pages load; saving/searching returns 500 until Neon is connected.
- Neon: project `super-king-70494803` (org `org-aged-band-41318484`) linked via `neon.ts`; `neon deploy` not run (needs NEON_API_KEY / sign-in, not provided).

## Pending (in order)
1. Neon `DATABASE_URL` (pooled) into Vercel env vars; create migration `npx prisma migrate dev --name job1_init` (commit `prisma/migrations`), apply to Neon.
2. Vercel env: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_CHAT_ID` (from @userinfobot, given by Kayes), `CRON_SECRET`. Redeploy; set Telegram webhook.
3. Run acceptance tests (Jobs 1–5, see `docs/CLAUDE-PROMPT.md`): Telegram "Saved ✓", search finds it, private capture, books/videos(409 on duplicate)/days/podcasts/habits streak, nudge arrives with Bearer CRON_SECRET (Vercel Hobby cron or free external scheduler — never pay).
4. Add auth (shared-secret header / login) before wider use.
5. UI/UX jobs: component library, mascot colour check, dashboard layout, accessibility audit; install `kayes-ai-design-tokens.css` (not yet in repo).
6. Later: local Whisper voice (currently `/api/voice` = 501), pgvector semantic search, nightly encrypted `pg_dump` backup to PC, Hermes/Rakazo POC on Kayes's PC, V2.1 blueprint workflows, mascot expression/pose sheets (only on request).

## Open inputs from Kayes
Neon connection string (or NEON_API_KEY), Telegram bot token, Telegram chat id. Never via chat text.
