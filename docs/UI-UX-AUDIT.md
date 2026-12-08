# KAYES AI / SENAPATI — UI/UX Audit (Phase 1, read-only)

Date: 2026-12-08 · Baseline commit: `a3285ea` · Scope: Learning Vault web app (`app/`, `src/components/`, `app/globals.css`).
No code was changed in this phase.

## 0. Method and honest limits

- Built the app (`next build`) and ran it (`next start`) locally, then drove it with Playwright at 5 viewports × 7 routes = 35 screenshots (360×800, 390×844, 768×1024, 1440×900, 1920×1080). Measured horizontal overflow, h1 count and tap-target size per page.
- Read: `app/layout.tsx`, `app/globals.css`, `src/components/*`, all 7 page files, fetch/error/date patterns.
- **The YouTube videos were NOT watched.** I cannot play video. The skills named in the brief (dashboard layout, light SaaS palette, 4px grid, component consistency) are applied from the written prompt and general design-system practice, not from the video content. A transcript tool exists but costs credits; I did not use it without approval.
- The database is not connected on the live site, so every "data" state seen here is the failure/empty state. Populated-state layouts (long titles, many books, Bangla text) were **not** visually verified yet.

## 1. Route inventory

| Route | File | Data source | Notes |
|---|---|---|---|
| `/` | `app/page.tsx` (368 lines) | `/api/days`, books, videos, habits | Dashboard + nav cards |
| `/books` | `app/books/page.tsx` (292) | `/api/books`, notes, sessions | Add book, list, notes, sessions |
| `/videos` | `app/videos/page.tsx` (173) | `/api/videos` | |
| `/days` | `app/days/page.tsx` (160) | `/api/days` | Diary / daily reflection |
| `/podcasts` | `app/podcasts/page.tsx` (157) | `/api/podcasts` | |
| `/habits` | `app/habits/page.tsx` (144) | `/api/habits` | |
| `/briefing` | `app/briefing/page.tsx` (338) | `/api/briefing` | Morning briefing |

All pages are client components using `fetch` in effects; no server rendering of data, no `loading.tsx` / `error.tsx` / `not-found.tsx`.
API-only routes (not UI): capture, search, telegram, voice (501 stub), nudge, briefing.
No search UI exists although `/api/search` does.

## 2. Information architecture / navigation

- Bottom nav (`src/components/BottomNav.tsx`) shows 5 items: Home, Books, Videos, Days, Habits.
- **Podcasts and Briefing are unreachable from the nav**; they exist only as cards at the bottom of Home (`app/page.tsx:340,354`). On any other page they are dead ends.
- Every page has a "← Vault home" link on top, which duplicates Home in the bottom nav.
- No desktop nav: at ≥768px the same fixed bottom bar is used, centred under a 720px column (seen at 1920×1080: nav floats mid-screen).
- No search entry point.
- `app/components/BottomNav.tsx` is a re-export of `src/components/BottomNav.tsx` (duplicate path, confusing).

## 3. Component inventory

`src/components/`: BottomNav, Button, Card, EmptyState, Input, ProgressBar, SectionHeader, TagChip, Textarea (9). 

Gaps: no Select, Checkbox/Toggle, Dialog/Sheet, Toast, Skeleton, ErrorState, Badge/StatusPill, PageHeader, Tabs, Sidebar, Icon wrapper, Stat card. Pages hand-roll these with ad-hoc class names (`.nav-card`, etc.). `Input` renders placeholder text identical to its label (see Books form: label "Title — e.g. The 48 Laws of Power" **and** the same placeholder) — placeholder-as-duplicate-label.

## 4. CSS / token audit (`app/globals.css`, 472 lines)

- Dark-only theme with OKLCH tokens. No light tokens, no `prefers-color-scheme`, `themeColor: "#0B1220"` hard-coded in `app/layout.tsx`.
- Tokens are defined, but the brief's palette (#F7F9FC, #315BC9, #0F766E, …) does not exist anywhere.
- Layout is capped by `.shell { max-width: 480px }` then `720px` at ≥768px (`globals.css:90–97`), and `.topbar-inner` the same (`:114–122`). At 1440 and 1920 roughly 50–65% of the width is empty.
- Only one breakpoint (768px). No ≥1024 layout, no sidebar.
- No `prefers-reduced-motion` handling anywhere.
- Plain CSS, no Tailwind (header comment says so). Consistent with the locked stack; migration is a proposal item, not an assumption.
- Previously fixed in this repo: an orphaned duplicate `.topbar` block (build break) — evidence that the file was machine-generated and merged without a lint pass.

## 5. Typography

- `app/layout.tsx:3` loads **Inter, Manrope and Noto Sans Bengali**. Manrope is used for headings (visible in the "Morning Briefing" h1). The brief specifies Inter + Noto Sans Bengali only → remove Manrope (also saves a font download).
- Copy mixes English and Banglish inconsistently: "Abar try koro" (briefing error button) next to English "Add a book" / "No books yet". Needs one decision: UI chrome in English, user content in Bangla/Banglish.
- Page subtitles contain build-status jargon: "Job 2 — page-wise notes…" (Books). Internal job numbers are not user-facing copy.
- Body size and line-height were not formally measured beyond screenshots; looks fine on mobile, small (≈13px) for helper text.

## 6. Responsive layout (measured)

| Viewport | Overflow | h1 count | Tap targets <44px | Observation |
|---|---|---|---|---|
| 360×800 | none | 1 | 0 | OK |
| 390×844 | none | 1 | 0 | OK |
| 768×1024 | none | 1 | 0 | 720px column, nav centred |
| 1440×900 | none | 1 | 0 | content ≈50% width, large empty gutters |
| 1920×1080 | none | 1 | 0 | content ≈35% width, nav floating |

Good news: nothing breaks. Bad news: desktop and tablet are just a stretched phone layout.

## 7. States (loading / empty / error / offline / success)

- **Failure looks like empty (P0-class UX bug).** With the API failing (no DB), `/books`, `/videos`, `/days`, `/podcasts`, `/habits` all render the friendly "No books yet — add the first one" EmptyState. The user cannot tell "no data" from "server broken", and may try to add data that will not save.
- `/briefing` is the only page with an explicit error state ("Could not build the briefing." + retry button), and it uses Banglish copy.
- Loading: text-only / none; no skeletons; no `loading.tsx`.
- Offline: no handling, no PWA manifest/service worker.
- Success: no toasts; saves silently update lists (or, with failure, silently do nothing visible).
- Forms: no inline validation messages observed; disabled "Add book" button looks washed-out blue (low contrast, see 1920 screenshot) with no explanation of why it is disabled.

## 8. Accessibility (WCAG 2.2 AA target)

Observed / measured:
- One `h1` per page ✔; `lang`/landmarks not fully verified.
- No tap target under 44px at the 5 viewports ✔.
- Form labels exist ✔, but placeholder repeats label text.
- Disabled primary button on dark bg: text vs background contrast visibly low (needs measured check in Phase 4).
- No `prefers-reduced-motion`.
- Internal navigation uses `<a href>` instead of `next/link` → full page reloads, losing client state and making navigation feel slow. Not an a11y failure by itself but harms perceived performance.
- No skip-to-content link; no visible focus-style audit performed yet (to verify in Phase 4).
- Existing `docs/ACCESSIBILITY.md` claims compliance; it was written for the dark theme and cannot be trusted for the redesign.

Not yet verified (listed so they are not assumed fine): focus order, keyboard-only flows, screen-reader names for icon-only controls, colour contrast of every token pair, 200% zoom/reflow.

## 9. Mascot placement

- Mascot image (the real-photo master anchor) is used as a small round avatar in the topbar and as the EmptyState illustration (≈88px square on Books).
- Appears identically on every empty state → repeated, adds no information; on a failing API it presents a cheerful "No books yet".
- `public/mascot/` includes 6 expressions and 6 poses that are not used. Using different expressions for success/error/empty would be allowed by the asset set but **the master anchor must not be altered** (sha256 locked in CLAUDE.md). Any new use of poses is a design proposal, not a change to the asset.
- Privacy: mascot is a personal photo of the owner but is shipped in a PUBLIC repo already — flagged for the owner, not changed here (a locked decision).

## 10. Documentation vs implementation conflicts

1. `docs/HANDOFF.md` / reports describe the app as "live" — the deployed site has **no `DATABASE_URL`**, so saving, search, Telegram, nudge, briefing and backup do not work. `prisma/migrations/` does not exist.
2. `app/globals.css` header says "no Tailwind" (true) but the brief anticipates Tailwind/shadcn; the brief itself says do not migrate blindly.
3. `docs/ACCESSIBILITY.md` and `docs/UI-REDESIGN-REPORT.md` describe a dark design system; the new brief asks for light. These docs become stale after Phase 3.
4. `kayes-ai-design-tokens.css` is referenced in the brief/handoff but was never provided; tokens must be derived from the brief's palette.
5. Brief says expose only real routes — consistent with the code (7 routes), but Home contains copy implying features by "Job N" labels.
6. Brief mentions `/api/briefing?view=1`-style data being public; in code it returns learnings text with no secret (see P0 #3).

## 11. Problems, prioritised

### P0 — functional or privacy-breaking
1. **Silent API failure rendered as empty state** — `app/books/page.tsx`, `videos`, `days`, `podcasts`, `habits`, `app/page.tsx` (list loaders do `if (res.ok) setX(...)` with no `else`, e.g. `books/page.tsx:57`, `videos:40`, `days:47`, `podcasts:37`, `habits:36`; no `catch`, so a network error also throws unhandled). Save actions do show a message (`Could not add the book.`) but the list stays on the friendly empty state. Impact: user believes the app works.
2. **Date uses UTC, not Dhaka** — `todayKey()` at `app/page.tsx:22` and `app/days/page.tsx:28` (both build the date from `getUTCFullYear/Month/Date`). Between 00:00 and 06:00 Dhaka time the app files entries under *yesterday*; the 21:30 Dhaka nudge relates to the wrong day. Impact: wrong diary/day data.
3. **Public, unauthenticated exposure of learnings** — `/api/briefing?view=1` returns learning text without any secret/auth on a public URL (and the repo is public). Impact: privacy rule "Private data must not be public". Decision needed from Kayes; also add auth before wide sharing (known gap in CLAUDE.md).
4. **App is non-functional on production** — no DB env, no migration. Not a UI bug but blocks any real acceptance test of the redesign with live data.

### P1 — significant UX
5. Podcasts and Briefing not in navigation; no desktop sidebar; nav floats mid-screen on wide screens.
6. Layout capped at 480/720px; desktop and tablet underuse space; single breakpoint.
7. Light theme absent; hard-coded dark `themeColor`.
8. Manrope loaded beyond spec; inconsistent Banglish copy; "Job N" jargon in headings.
9. `<a href>` instead of `next/link` for internal links (`app/page.tsx:322–354` and others) → full reloads.
10. No Skeleton / ErrorState / Toast / Select / Dialog components; each page rolls its own.
11. Disabled primary button low contrast and unexplained.
12. Placeholder duplicates label in `Input`.
13. Duplicate `BottomNav` path (`app/components/BottomNav.tsx`).

### P2 — polish
14. No `prefers-reduced-motion`; no skip link; focus styles unverified.
15. Mascot repeated identically on every empty state; unused expressions.
16. No global search UI despite `/api/search`.
17. No offline/PWA affordances for a phone-first app.
18. `docs/ACCESSIBILITY.md`, `docs/UI-REDESIGN-REPORT.md` will be stale; update in Phase 5.
19. Whole-page client components (up to 368 lines) mix fetching, state and markup; extract hooks/components during Phase 3.

## Evidence

Screenshots (scratchpad, not committed): `/tmp/claude-0/s/335465759881/scratchpad/audit/*.png` — 35 files named `<viewport>-<route>.png`. Key ones: `d1920-books.png` (wide-screen emptiness, floating nav, disabled button, empty-state mascot) and `m390-briefing.png` (Banglish error copy, no data context).

## Next step

Phase 2 — design proposal (light tokens, IA, desktop/mobile wireframes, component spec, before/after for Home, Books, Days, and the styling decision: refactor plain CSS vs Tailwind/shadcn). **Stop and wait for Kayes's approval before any implementation.**
