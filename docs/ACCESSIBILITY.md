# Accessibility Audit — KAYES AI Learning Vault (WCAG 2.2 AA)

Audited 2026-12-08, UI/UX jobs 2–5. Method: every text/background pair used in
`app/globals.css` and the pages was computed with a Python script
(OKLCH → sRGB → WCAG relative luminance → contrast ratio) — no guessed numbers.
Script: `/tmp/a11y/contrast.py` (OKLCH conversion per the CSS Color 4 spec).
Resolved token values (computed): bg `#0b1220`, card `#111620`, card-2 `#191f2b`,
border `#646c7c` (fixed), ink `#ebeff5`, muted `#969fb0`, faint `#697282`,
blue-50 `#265ac8`, blue-70 `#689bff`, blue-80 `#90bdff`, teal-50 `#07736b`,
teal-70 `#63aea6`, teal-80 `#8fcbc4`, amber `#f4b740`, danger `#d02a3a` (fixed),
error text `#ff9d97`.

Thresholds: **4.5:1** normal text, **3:1** large text (≥24px, or ≥18.66px bold)
and non-text UI components (WCAG 1.4.11).

## 1. Contrast — text pairs (all PASS after fixes)

| # | Foreground | Background | Ratio | Required | Result | Where used |
|---|-----------|------------|-------|----------|--------|------------|
| 1 | ink `#ebeff5` | bg `#0b1220` | 16.22:1 | 4.5:1 | PASS | body text |
| 2 | ink | card `#111620` | 15.69:1 | 4.5:1 | PASS | text / row titles on cards |
| 3 | ink | card-2 `#191f2b` | 14.30:1 | 4.5:1 | PASS | `.badge` text |
| 4 | muted `#969fb0` | bg | 7.03:1 | 4.5:1 | PASS | `.muted`, `.small`, `.page-sub`, `.hero-date`, `.foot-note` |
| 5 | muted | card | 6.80:1 | 4.5:1 | PASS | `.row-meta`, `.stat-label`, `.empty-text` |
| 6 | muted | card-2 | 6.20:1 | 4.5:1 | PASS | `.status-pill` text |
| 7 | placeholder (now muted) | bg (input) | 7.03:1 | 4.5:1 | PASS | input/textarea placeholders — **FIXED** (was faint `#697282`, 3.86:1) |
| 8 | blue-80 `#90bdff` | bg | 9.73:1 | 4.5:1 | PASS | blue tint text, `.row-title-link` |
| 9 | blue-80 | card | 9.41:1 | 4.5:1 | PASS | `.card-title`, `.result-group h3`, `.subhead` |
| 10 | teal-80 `#8fcbc4` | bg | 10.26:1 | 4.5:1 | PASS | links (`a`), `.hero-line` |
| 11 | teal-80 | card | 9.92:1 | 4.5:1 | PASS | `.msg`, `.nav-card-count` |
| 12 | teal-80 | card-2 | 9.05:1 | 4.5:1 | PASS | teal text on raised surfaces |
| 13 | amber `#f4b740` | bg | 10.43:1 | 4.5:1 | PASS | topbar wordmark span (18px bold) |
| 14 | amber | card | 10.09:1 | 4.5:1 | PASS | bottom-nav active label (11px bold); `.stat-num` (26px, large-text 3:1 also passes) |
| 15 | white `#ffffff` | blue-50 `#265ac8` | 6.22:1 | 4.5:1 | PASS | primary `.btn`, `.badge-blue` |
| 16 | white | teal-50 `#07736b` | 5.72:1 | 4.5:1 | PASS | `.btn-teal`, `.badge-teal`, `.chip.active`, `.status-pill.active` |
| 17 | bg `#0b1220` | amber | 10.43:1 | 4.5:1 | PASS | `.btn-amber`, `.badge-amber` (dark text on amber) |
| 18 | white | danger `#d02a3a` | 5.15:1 | 4.5:1 | PASS | `.btn-danger` — **FIXED** (was `#de3a46`, 4.38:1) |
| 19 | error `#ff9d97` | bg | 9.38:1 | 4.5:1 | PASS | `.msg-error` |
| 20 | error `#ff9d97` | card | 9.07:1 | 4.5:1 | PASS | `.msg-error` on cards |

**Text pairs: 20/20 PASS after fixes (17/20 before fixes).**

## 2. Contrast — non-text UI (3:1, WCAG 1.4.11)

| # | Element | Ratio | Required | Result |
|---|---------|-------|----------|--------|
| 21 | Focus outline blue-70 `#689bff` vs bg | 6.88:1 | 3:1 | PASS |
| 22 | Focus outline blue-70 vs card | 6.66:1 | 3:1 | PASS |
| 23 | Focus outline blue-70 vs card-2 | 6.07:1 | 3:1 | PASS |
| 24 | `.chip` border teal-70 `#63aea6` vs card | 7.02:1 | 3:1 | PASS |
| 25 | `.chip` border teal-70 vs bg | 7.25:1 | 3:1 | PASS |
| 26 | Card/input/divider border `#646c7c` vs bg | 3.55:1 | 3:1 | PASS — **FIXED** (was `#272e3c`, 1.38:1) |
| 27 | Border vs card | 3.43:1 | 3:1 | PASS — **FIXED** (was 1.33:1) |
| 28 | Border vs card-2 | 3.13:1 | 3:1 | PASS — **FIXED** (was ~1.30:1) |

**Non-text UI: 8/8 PASS after fixes (5/8 before fixes).**

Notes:
- The progress bar fill (teal/blue gradient on the border-coloured track) is
  decorative progress, not a boundary — its visibility comes from the fill
  itself, not from the 3:1 border rule.
- `.btn:disabled` uses `opacity: 0.55`; disabled controls are exempt from
  1.4.3 (inactive user-interface components).
- Blue-50/Teal-50 are never used as text on dark, and Amber is never used as
  body text — per the design-system rules. (Sanity check: ink on amber is
  1.56:1, which is why that combination is banned; it appears nowhere.)

## 3. Touch targets (≥ 48px)

| Element | Size | Result |
|---------|------|--------|
| `.btn` (all variants) | min-height 48px | PASS |
| `.btn-sm` (status toggles) | min-height 48px | PASS — **FIXED** (was 40px) |
| `.chip` (tag filters) | min-height 48px | PASS — **FIXED** (was 36px) |
| `.status-pill` (READING/PAUSED/FINISHED, PLANNED/DOING/DONE) | min-height 48px | PASS — **FIXED** (was 40px) |
| `.bottom-nav-item` | min-height 48px | PASS |
| `.back-link` | min-height 48px | PASS — **FIXED** (was 44px) |
| `.row-title-link` (book titles) | min-height 48px | PASS — **FIXED** (was ~26px, no minimum) |
| `.nav-card` (whole card is the link) | ~90px tall | PASS |
| `.input` / `.textarea` | ~50px tall (12px padding + 16px text) | PASS |

## 4. Focus states

- Global `:focus-visible` — 3px solid blue-70 `#689bff`, 2px offset — applies
  to every button, link, input, chip and nav item. Contrast of the outline
  vs every surface is ≥ 6.07:1 (rows 21–23 above).
- `.input` / `.textarea` `:focus` — border turns blue-70 plus a 3px
  35%-opacity blue ring, in addition to the global outline.
- No `outline: none` without a replacement anywhere.

## 5. Form labels

- Every input on the five section pages now has a visible `<label>` wired
  with `htmlFor`/`id` via the shared `Input` / `Textarea` components
  (`src/components/`). Label wording is the same wording the old pages used
  as placeholder text, so nothing was renamed.
- Home page: search input and quick-capture textarea use `aria-label`
  ("Search the vault" / "Save something to the vault") — no visible label,
  same as the approved home design.
- Status toggle groups (book status, podcast plan status, habit check) use
  `aria-pressed`; tag chips use `aria-pressed`; the book progress bar uses
  `role="progressbar"` with `aria-valuenow/min/max` and a text label.

## 6. Bengali text

- `Noto Sans Bengali` is loaded in `app/layout.tsx` via `next/font/google`
  (subsets `bengali` + `latin`, weights 400/500/600/700) and sits in the font
  stack right after Inter (`--font-bengali`), so any Bengali-script text
  (e.g. diary entries) renders in Noto Sans Bengali, falling back to system
  fonts only if the webfont fails. The UI itself is English + Roman-script
  Banglish ("Ajke ki shikhle?", "Smritilipi"), which renders in Inter.
- Could not be visually verified on this VM (no rendered screenshot) —
  see "Not verified" below.

## 7. Fixes applied (2026-12-08)

1. Placeholder colour `navy-faint` → `navy-muted` (3.86:1 → 7.03:1).
2. `--danger` OKLCH lightness 0.60 → 0.56 (`#de3a46` → `#d02a3a`,
   white-on-danger 4.38:1 → 5.15:1). The old habits-page "Missed" red
   `#b3382e` is gone — the button now uses `.btn-danger`.
3. `--navy-border` OKLCH lightness 0.30 → 0.53 (`#272e3c` → `#646c7c`,
   vs bg 1.38:1 → 3.55:1, vs card 1.33:1 → 3.43:1, vs card-2 → 3.13:1).
   Borders are visibly lighter now — intended, cards read better on dark.
4. Touch targets raised to 48px: `.btn-sm` 40→48, `.chip` 36→48,
   `.status-pill` 40→48, `.back-link` 44→48, `.row-title-link` added 48px min-height.
5. Old inline-style pages replaced by the component library — this removed
   the old low-contrast greys (`#5b6b7f` on white, `#8a99ad` inactive
   buttons) entirely; no such colours remain in the section pages.

## 8. Not verified on this VM

- **Visual rendering**: no browser screenshot was possible here, so the
  360px layout, the mascot framing, and Bengali glyph rendering were checked
  by reading CSS/layout math only (see the dashboard checklist in the build
  report). Verify on a real phone / in Claude's preview before shipping.
- **Screen-reader pass**: structure is semantic (`<nav>`, `<header>`,
  `<main>`, labelled forms, `aria-current="page"` on the active nav tab),
  but no screen reader was run here.
- **Reduced motion**: no animations except a 0.4s progress-bar width
  transition and a 0.15s button hover — no `prefers-reduced-motion` rule
  added; acceptable at this scale, flag for a later pass if motion is added.

## Summary

- **Contrast: 28/28 pairs PASS** (text 20/20, non-text UI 8/8) after fixes.
- **Touch targets: 9/9 PASS** (≥ 48px everywhere interactive).
- **Focus: visible 3px outline on all interactive elements.**
- **Labels: every form field labelled (visible `<label>` or `aria-label`).**
- **Remaining failures: none.**
