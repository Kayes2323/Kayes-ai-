# Claude Code ke deoar prompt — KAYES AI Learning Vault, Job 1

Copy-paste this prompt into Claude Code (with the ZIP attached/unzipped). Do NOT paste any password, token or DATABASE_URL in chat — those go only in `.env.local` / Vercel env vars.

---

Ei ZIP-e ache KAYES AI — Learning Vault-er **Job 1: Capture Inbox + Core Database + Search**.

Stack (FINAL, bodlano jabe na): Next.js App Router + Prisma 7 + Neon Free Postgres (cloud) + Vercel free. $0, kono card na, kono paid fallback na. Kayes phone-e beshi use korbe, PC sobsomoy on thake na — tai local-PC plan bad, Neon cloud final. Vocabrain Firebase-ei thakbe, eta alada repo.

ZIP-er vitore:
- `job1/` — pura Next.js app (API routes: `/api/capture`, `/api/search`, `/api/telegram`, `/api/voice` stub; dashboard `app/page.tsx`; `prisma/schema.prisma`; `lib/prisma.ts`; `README.md`; `BUILD-REPORT.md`)
- `FINAL-DECISION.md` — siddhanto: capture privacy diye vag (Telegram sudhu non-sensitive quick capture, diary/private note local dashboard theke), search 3 stor (exact → full-text → pore pgvector), daily nudge rat 9:30 PM Dhaka (Job 4-e), Job 1–5 order.

Tomar kaj (step-by-step):
1. Notun repo banao (nam: `kayes-ai` ba `learning-vault`), ZIP-er `job1/`-er content root-e rakho. `FINAL-DECISION.md` repo-te rakho.
2. Neon-e free project khule (ami DATABASE_URL dibo) `DATABASE_URL` `.env.local`-e boshao — pooled connection string. Kono real secret repo-te commit korbe na, `.env.local` git-ignored ache.
3. `npm install` chalao, tarpor `npx prisma migrate dev --name job1_init` — sob table Neon-e banabe.
4. `npx tsc --noEmit` chalao — clean hote hobe. Ekta kotha age theke jani: Muse-er VM-e `prisma generate` choleni (Prisma CDN `binaries.prisma.sh` reach hoyni), tai `lib/prisma.ts`-e `../generated/prisma` missing bole ekta error chilo — generate-er por oita chole jaoar kotha. Na gele amake bolo.
5. Vercel-e deploy koro (free), env var boshao: `DATABASE_URL` (pooled), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`.
6. Telegram bot (@BotFather-e `/newbot`) baniye webhook set koro: `https://api.telegram.org/bot<token>/setWebhook?url=https://<vercel-url>/api/telegram&secret_token=<secret>`
7. Acceptance test kore report dao:
   - Telegram-e message pathale bot "Saved ✓" reply dey kina
   - Dashboard-e search korle message-ta sathe sathe pawa jay kina
   - Dashboard capture box theke PRIVATE note save kore search-e pawa jay kina

Rules:
- Prisma version 7-ei rakho (`^7.0.0`), kokhono `latest` na (v8 alada vabe kaj kore).
- Schema Prisma 7 format-ei rakho: generator `prisma-client`, datasource-e kono `url` na — URL `prisma.config.ts`-e.
- Kono AI call Job 1-e nai — private content kono cloud AI-te pathabe na. Voice (`/api/voice`) ekhon 501 stub — pore local Whisper asbe, ekhane kichu korbe na.
- No auth ekhono nai — eta jano, kintu Job 1-e auth add korbe na; porer job-e asbe.
- Deploy/production-e kichu korar age amake janabe. Kono paid service, kono card, kono secret chat-e chaibe na.
