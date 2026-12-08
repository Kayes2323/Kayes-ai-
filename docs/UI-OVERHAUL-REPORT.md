# UI overhaul report — light theme (branch `feat/light-ui-overhaul`)

Status: implemented locally, **not pushed, not deployed, not merged**. Base: `88d29bf` (audit).
Styling decision: **keep plain CSS** (no Tailwind/shadcn). Reason: $0 rule, zero new dependencies, and all 9 existing components + 7 pages keep their class names, so the theme swap did not need a rewrite. Revisit only if the component count grows a lot.

## What changed (maps to docs/UI-UX-AUDIT.md)
| Audit item | Change |
|---|---|
| P0 UTC date | `src/lib/dhaka.ts` (`dhakaToday`, Asia/Dhaka); `todayKey()` in Home and Days now uses it. Verified: 2026-12-08 20:00Z → `2026-12-09`. |
| P0 failure looks empty | Books, Videos, Days, Podcasts, Habits: loading = `Skeleton`, failed = `ErrorNotice` with "Try again", empty = `EmptyState` only when the load succeeded. Network errors are caught. |
| P1 nav gaps | `src/lib/nav.ts` = single list of the 7 real routes. Phone: bottom nav (5) + "More" (Podcasts, Briefing). Tablet: compact rail. Desktop: 248px sidebar. |
| P1 light theme | Tokens from the brief in `app/globals.css`; `themeColor` `#F7F9FC`. |
| P1 layout caps | Content max 560 / 720 / 960 / 1160px; two-column card grid at ≥1280px. |
| P1 fonts/copy | Manrope removed (Inter + Noto Sans Bengali). "Job N" jargon and most Banglish replaced with English. **The Briefing page headings and the Telegram briefing text (`app/api/briefing/route.ts`) are still Banglish** ("Boi porchho", "Gotokal ki shikhle") — left as is because it is Kayes's personal briefing voice; needs a decision (keep Banglish, or Bangla script / English). |
| P1 `<a href>` | Home cards use `next/link`; the redundant "← Vault home" links are removed. |
| P1 components | Added Icon (single inline set; emoji icons removed), Sidebar, ErrorNotice, Skeleton. Duplicate `app/components/BottomNav.tsx` deleted. |
| P1 disabled button / placeholder=label | Disabled button is a neutral grey with 4.95:1 text; 20 duplicate placeholders removed. |
| P2 a11y | Skip link, `prefers-reduced-motion`, focus ring kept, `aria-current`, `aria-expanded` on More. |

## Not changed (needs Kayes)
- `/api/briefing?view=1` still exposes learnings without auth (P0 #3) — decision pending.
- No DB on production, no migration — redesign verified only with the API failing (error state), not with data.
- Mascot: master anchor file untouched; only its display size on empty states changed (88→72px).
- No search page, no PWA/offline.

## Verification (run locally, production build)
- `npx tsc --noEmit`: clean. `npm run build`: passes. There is **no lint script** in package.json (ESLint is not installed) — lint was not run.
- 5 viewports × 7 routes = 35 pages: 0 horizontal overflow, 0 tap targets under 44px, exactly one h1 each.
- Contrast (calculated): all text/surface pairs ≥ 4.84:1; control border 3.65:1 on white, 3.46:1 on bg (needs ≥ 3:1).
- Browser check: More menu lists Podcasts + Briefing, closes on Esc and after navigation; first Tab stop is "Skip to content".
- Screenshots: `/tmp/claude-0/s/335465759881/scratchpad/after/` (not committed).

## Known gaps / honest limits
- No screen-reader or real-device test; no 200% zoom check; no populated-data screenshots (no DB).
- Home on wide screens leaves a gap beside the short Search card (two-column flow); cosmetic.
- Some page code indentation is slightly off after the automated edit (no formatter installed).
- `docs/ACCESSIBILITY.md` and `docs/UI-REDESIGN-REPORT.md` still describe the old dark theme.
- The YouTube videos were not watched.
