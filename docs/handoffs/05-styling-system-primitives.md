# 05: Missing UI primitives, inline styles and thin tokens (P2)

Shared rules: [README.md](README.md). **The type scale (font sizes, heading steps, `.font-hand`) is now in [11-type-hierarchy.md](11-type-hierarchy.md).** This package keeps primitives, spacing, radius, z-index and breakpoints. Rule-level breaches (`--warn-*`, chart hex colours, font literals) are in [06-convention-violations.md](06-convention-violations.md).

## Status (2026-11-23)

- **Done:** the z-index scale. `tokens.css` has `--z-raised` (1), `--z-sticky` (10, the desktop top bar and the mobile section nav), `--z-appbar` (20), `--z-scrim` (30), `--z-sheet` (40) and `--z-skip` (100). The dead 61 and 70 on `.m-menu-sheet` and `.m-subview` are gone: both are modal dialogs in the top layer, where z-index does nothing. Test: `src/styles/zIndex.test.ts` (no raw z-index in CSS or components, every `--z-*` defined, scale in order).
- **Checked, not a live bug:** the 840px vs 900px breakpoints. At ≤900px `App.tsx` renders only `MobileLiveSheetView`, so `.chart-split-two` (840px) and the desktop selectors in the `max-width: 900px` block (`.view-grid`, `.inputs-grid`, `.app-frame`) never match a rendered element. Only `.mc-meta` in that block reaches mobile. The single shared constant is still worth doing, as tidiness; the dead rules can go with it.
- **Done (later, 2026-11-23):** spacing and radius scales and the breakpoint constant.
  - `tokens.css` has `--r-sm` 4 / `--r-md` 8 / `--r-lg` 12 / `--r-pill` and `--space-0-5` … `--space-8` (a 4px grid with 2, 6 and 10 half steps). Every CSS radius maps to them (2–5 → sm, 6–9 → md, 10–16 → lg, so desktop and mobile cards are both 12; 100px → pill). Every `gap` uses the scale; the odd gaps snapped (5 → 4, 7 → 6, 13/14 → 12, 18 → 16, 1 → 2). Padding uses the scale wherever its value is on it (73 declarations); off-grid paddings are left. Guard: `src/styles/spacing.test.ts`.
  - `src/lib/breakpoints.ts` exports `MOBILE_MAX_PX` (900) and `MOBILE_QUERY`, which `useIsMobile` uses. The dead 840px block and the desktop-only rules in the `max-width: 900px` block are gone (only `.mc-meta` was left there). Guard: `src/styles/breakpoints.test.ts` fails on any media width other than 900 / 901.
- **Done (later, 2026-11-23):** primitives and inline styles, so **05 is complete**.
  - `inputs/SegmentedToggle` (fieldset, sr-only legend, `aria-pressed` buttons) replaces the seven `.real-toggle` copies.
  - `charts/ReadoutBox` (`ReadoutBox`, `ReadoutPillRow`, `ReadoutText`, `PercentileStrip`) for the seven readouts and `PlanSuccessHeadline`.
  - `dashboard/KpiTile` for the hero row and `LifetimeTotals`. `ChartCard variant="mobile"` replaces `MobileCard`; `ProseCard` replaces the eight hand-rolled Assumptions/FAQ cards (now labelled by their headings).
  - `layout/CountrySelect` and `layout/ResetControl` replace the TopBar and mobile-menu copies (ResetControl also triggers the Undo toast, 07).
  - Inline styles: 211 → 21. What's left is data: bar widths, accent and segment colours, marker positions, popover coordinates, the tornado gutter. Static styles became named classes on the token scales; emphasis and sign states use `data-*` attributes (`data-emphasis`, `data-op`, `data-sign`). Guard: `src/styles/inlineStyle.test.ts` (a ratchet at 21, and no inline font size, margin, padding or line height).
  - Found on the way: both income waterfalls drew their fee divider with `var(--rule)`, which was never defined; it is `--hair` now.

## Problem

The look is consistent, but nothing in the code enforces it. Each screen hand-builds the same pieces.

### Inline styles

- 211 `style={{…}}` sites in components and views, with 68 numeric `fontSize` values in 8 sizes (including 9.5, 11.5 and 12.5).
- `src/views/DashboardView.tsx` alone has 32, for example `style={{ margin: 0 }}` on every `<dd>` (roughly lines 101-135).

### Repeated UI with no shared component

- **Segmented toggle, copied 6 times**, each reusing the `.real-toggle` class: `RealToggle.tsx`, `LanguageSwitch.tsx`, `SalaryRow.tsx`, `InvestmentRateSection.tsx:184-198`, `SensitivityTornado.tsx:250-264` and `MobileTornado.tsx`.
- **Readout box:** the same inline box (`bg-2`, hairline border, radius 6, padding 10px 12px) appears in about 8 `*Readout.tsx` components.
- **Percentile strip:** the 5-column strip is copied in `McIncomeReadout`, `RetirementWealthReadout` and `EndingWealthReadout`.
- **Cards:** `MobileCard` (`MobileCanvas.tsx:66`) duplicates `layout/ChartCard.tsx`. Assumptions and FAQ hand-roll the `chart-card-title` markup 8 times.
- **KPI tiles:** the dashboard KPI tiles are inline markup.
- **Top-bar controls:** the country `<select>` and the Reset + `ConfirmDialog` flow are built separately in `layout/TopBar.tsx` and `mobile/MobileMenuSheet.tsx`.

### Tokens and CSS (`src/styles/`)

- **`tokens.css` is 20 lines:** 18 colour custom properties and 1 shadow. There are no type, spacing, radius, z-index or motion tokens.
- **Counts:**

  | File                      | font-size                    | radius                       | px literals | `!important` |
  | ------------------------- | ---------------------------- | ---------------------------- | ----------- | ------------ |
  | `global.css` (2032 lines) | 94 declarations, 16 distinct | 48 declarations, 10 distinct | 494         | 6            |
  | `mobile.css` (1020 lines) | 41 declarations, 15 distinct | 22 declarations, 13 distinct | 243         |              |

  Across both files there are 55 distinct padding values, 12 distinct gap values, and 13 raw `box-shadow`s that don't use `--shadow`.

- **(done)** **z-index has no scale:** `global.css` uses 50/300/1000, and `mobile.css` uses 1/28/30/35/40/60/61/70.
- **Breakpoints disagree:** CSS uses 840px (`global.css:106`) and 900/901px (`:1948`, `:1968`), while the JS `useIsMobile` uses 900px. ~~Between 841 and 900px the CSS and JS choose different layouts.~~ Checked 2026-11-23: not a live bug; see § Status.
- **No dark mode:** there is no `prefers-color-scheme` or `data-theme`. Out of scope unless the user asks, but tokenising the chart colours (package 06) is a prerequisite.

## Already in place (from 03/06, 2026-11-23)

- `tokens.css` now has `--fs-min: 12px`, the text-safe `--sage-ink`, `--terracotta-ink`, `--blue-ink`, `--amber-ink` and `--warn-ink`, and `--warn-1`/`--warn-2`. Build the type scale on `--fs-min`.
- Charts: `chartColors`, `font`, `fontSans` and `FS_MIN` live in `chartOptions/_shared.ts` (a prerequisite for dark mode).
- The latest `impeccable detect` still flags `flat-type-hierarchy` on desktop (body 13px, h1 and h2 14px) and a few one-word `straggler` lines. Both fit the type-scale work here.

## Fix

1. Primitives: `SegmentedToggle`, `ReadoutBox`, `PercentileStrip`, `KpiTile`, and a `variant` on `ChartCard` (replacing `MobileCard`). Also a shared `CountrySelect` and `ResetControl`.
2. Tokens:
   - Type scale with about 5-6 steps, with a 12px minimum (coordinate with [03](03-accessibility-text-contrast.md)).
   - Spacing scale.
   - Radius scale (about 3 values).
   - z-index scale.
   - Breakpoint as one constant shared by CSS and `useIsMobile`.
3. Move inline layout styles into classes. Keep inline styles only for values that are genuinely dynamic, such as bar widths.
4. Do it incrementally, one primitive per commit. Use the Playwright screenshots (`npm run screenshots:chrome`, the existing e2e specs) to catch visual regressions.

## Suggested skills

- `impeccable` with `extract`: pull tokens and components into a design system.
- `impeccable` with `document`, optionally first: write DESIGN.md from the existing code so later passes have an authority.
- `impeccable` with `layout`, then `polish`.
- `codebase-design`: primitive APIs.
