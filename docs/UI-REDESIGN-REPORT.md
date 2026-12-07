# UI/UX Jobs 2–5 — Redesign Report (2026-12-08)

Folder: `complete/` (copy of the UI-redesign pack). Frontend files only.
**Untouched, as required:** `app/api/*`, `prisma/schema.prisma`, `package.json`
(no new dependencies), `vercel.json`, `.env.example`. No secrets added anywhere.
Mascot anchor untouched — sha256 still
`e64c9a4cdb95fe58b211998c8c0f10fabff22bac4aaca4e6a37f573a60a9723c`.

## 1. Component library — `src/components/`

| Component | What it is |
|---|---|
| `Card.tsx` | `<section class="card">` + optional `title` (blue or teal) |
| `Button.tsx` | variants `primary` (blue) / `teal` / `ghost` / `amber` / `danger`, sizes `md`/`sm`, `block`; all 48px tall |
| `Input.tsx` | labelled `<input>` — always renders a visible `<label>` wired via `htmlFor`/`id` |
| `Textarea.tsx` | same label wiring for `<textarea>` |
| `ProgressBar.tsx` | `current`/`total`, teal or blue fill, `role="progressbar"` + aria values |
| `TagChip.tsx` | filter chip button with `aria-pressed` |
| `EmptyState.tsx` | mascot image (decorative) + friendly title + line |
| `SectionHeader.tsx` | "← Vault home" back link + `.page-head` title + subtitle |
| `BottomNav.tsx` | moved here verbatim from `app/components/` |

`app/components/BottomNav.tsx` is now a re-export (`export { default } from
"../../src/components/BottomNav"`) so old imports keep working.
`app/layout.tsx` imports from `@/src/components/BottomNav`.

## 2. Section pages rewritten (same fields, labels, API calls)

`app/books`, `app/videos`, `app/days`, `app/podcasts`, `app/habits/page.tsx` —
all inline `style={...}` boxes/inputs/buttons replaced with the components +
`globals.css` classes. Verified: every form field, placeholder, button label,
endpoint and request body is identical to the Jobs 2–5 originals (only the
presentation changed). Visible labels were added using the old placeholder
wording; status toggles now use `.status-pill` / `Button` variants instead of
the old `#8a99ad` grey and `#b3382e` red. No old-style colour (`#5b6b7f`,
`#8a99ad`, `#d7dee8`, `#f6f8fb`, …) remains in any page.
`app/page.tsx` (home) now uses `EmptyState` for the no-results state.

## 3. Dashboard layout — checked

- [x] Mascot greeting present (hero: 96px anchor + "Welcome back, Kayes" + Dhaka date + Banglish line)
- [x] Quick-capture card present (PRIVATE save, `/api/capture`)
- [x] Snapshot cards present (pages today / best streak / books)
- [x] Nav cards to all five sections (Books, Videos, Days & Diary, Podcasts, Habits)
- [x] Bottom nav rendered by `layout.tsx` on every page; `.shell` has bottom padding for it
- [x] No horizontal overflow at 360px — **fixed two causes**:
  1. `.topbar` had `margin: 0 -16px` outside `.shell`, making it 32px wider
     than the viewport. Removed; added `.topbar-inner` (max-width 480/720px,
     same as `.shell`) so the wordmark lines up with page content.
  2. Flex rows (`.search-row`, `.inline-row`) could overflow: inputs now get
     `min-width: 0` and the `.field` wrapper is the flex item.
- Layout math at 360px: content 328px wide; 3-col stat grid ≈ 103px/col
  (labels wrap, no overflow); 2-col nav cards ≈ 159px/col; hero wraps to two
  lines. Not visually rendered on this VM — confirm on a real phone.

## 4. Mascot colour check

Method: Python PIL — 120×120 downsample, 32-step colour buckets + region
averages of the 1376×1824 anchor. Dominant colours: light warm grey
background `#dbd6cd` (~50% of pixels in the `#c0c0c0` bucket), shirt area
`#d5c9be`, cream trousers `#cfc3b5`, skin estimate `#bb8e76`. The image
contains **no** blue/teal/amber/dark dominance.

| Palette colour | Verdict |
|---|---|
| Blue `#2457C5` | No clash — absent from the image; used for buttons/titles only, never on the image. |
| Teal `#0F766E` | No clash — absent from the image; text/links only. |
| Amber `#F4B740` | No clash — complements the warm skin/cream tones; used as the thin ring around the mascot, which frames the light image against the dark theme. |
| Dark `#0B1220` | No clash — the light image pops against the dark background like a photo in a dark frame. |

**Overall: no clash.** Recommended tweak (CSS only, anchor untouched): keep
the existing amber ring (hero/topbar) and `navy-border` frame (empty states)
so the light image always has a defined edge on dark — already in place,
no change needed.

## 5. Accessibility — see `ACCESSIBILITY.md` (full table)

- **Contrast 28/28 PASS** (text 20/20, non-text UI 8/8) after 3 fixes:
  placeholder 3.86:1 → 7.03:1, danger white-text 4.38:1 → 5.15:1
  (`--danger` L 0.60 → 0.56), borders 1.38:1 → 3.55:1 vs bg
  (`--navy-border` L 0.30 → 0.53).
- **Touch targets 9/9 ≥ 48px** (`.btn-sm`, `.chip`, `.status-pill`,
  `.back-link`, `.row-title-link` all raised to 48px).
- Visible 3px focus outline on all interactive elements; every form field
  labelled; Noto Sans Bengali in the font stack.
- **Remaining failures: none.**

## 6. Verification

```
$ npm install --ignore-scripts   → added 181 packages in 18s
$ npx tsc --noEmit
lib/prisma.ts(7,30): error TS2307: Cannot find module '../generated/prisma'
```
That is the **only** error, and it is the expected one: the generated Prisma
client appears only after `prisma generate` on Claude's machine. No other
type errors. `next build` was not run (needs the generated client + env).

## Not verified on this VM (say plainly)

- Visual rendering (360px layout, mascot framing, Bengali glyphs) — checked
  by CSS/layout math only; needs a real phone or preview.
- Screen-reader pass — structure is semantic, but no screen reader was run.
- Runtime behaviour (API calls, Vercel deploy) — untouched code, but no live
  server was started here.
