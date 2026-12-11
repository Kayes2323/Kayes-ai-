# KAYES AI — Learning Vault

Personal learning vault (books, videos, podcasts, days, habits, inbox, search).
Stack: Next.js 15 + Firebase (Firestore + Google sign-in, free Spark plan) + Vercel free. $0, no card.

## Data layer
| File | Role |
|---|---|
| `lib/firebase-admin.ts` | Server-only Admin SDK (env `FIREBASE_ADMIN_*`; emulator when `FIRESTORE_EMULATOR_HOST` is set). |
| `lib/firebase.ts` | Browser SDK — used only for Google sign-in. Data never goes browser → Firestore. |
| `lib/auth.ts` | `requireOwner` (Bearer ID token, owner email only), cron secret checks. |
| `lib/db.ts` | Collection names, timestamps, search keywords, Dhaka-date helpers. |
| `firestore.rules` | Owner-only rules. Replace `OWNER_EMAIL_HERE` before deploying. |
| `prisma/schema.prisma` | Kept only as the data-model reference (no Prisma at runtime). |

## Setup
1. Firebase console (project `kayes-ai`): add a Web app, Firestore (production mode, `asia-south1`),
   Auth → Google, authorized domains `localhost` + your Vercel domain. Deploy `firestore.rules`.
2. Copy `.env.example` → `.env.local` and fill it in. Never commit it.
3. `npm install && npm run dev`.

## Auth rules
Every `/api/*` route needs `Authorization: Bearer <Firebase ID token>` of the owner, except:
`/api/telegram` (webhook secret), `/api/nudge` and `/api/briefing` cron mode (`CRON_SECRET`).
`/api/health` accepts the owner token or the `CRON_SECRET` bearer.

Crons (`vercel.json`): briefing `30 1 * * *` (07:30 Dhaka), nudge `30 15 * * *` (21:30 Dhaka).
