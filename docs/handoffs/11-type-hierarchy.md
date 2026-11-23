# 11: Type hierarchy, the hero number and Cyrillic fonts (P1 for fonts, P2 for the rest)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23.

This package **supersedes** two items elsewhere:

- [07 § Fonts](07-ux-perf-misc.md), raised to P1 here.
- [07 § Desktop layout → Hero KPI wrap](07-ux-perf-misc.md).

It is the type half of [05 § Tokens](05-styling-system-primitives.md). Do the type scale here; 05 keeps primitives, spacing, radius, z-index and breakpoints. Desktop layout structure stays as it is (user, 2026-11-23).

## Status (2026-11-23)

- **Done:** problem 1 (fonts) and problem 2's hero wrap, that is fix steps 1 and 3, plus step 4 for the hero figures.
  - `main.tsx` imports the per-weight fontsource files (`@fontsource/inter/400.css`, …) instead of `latin-*.css`. The per-weight files declare every subset with a `unicode-range`; the `latin-*`/`cyrillic-*` files have no range, so importing several of them would make the faces shadow each other. The browser fetches only the subsets a page uses: УКР pulls Inter Cyrillic (~8K a weight), and CZ/PL/HR text and ₴ (U+20B4) pull latin-ext (~36K a weight). The build emits 40 woff2 files (560K) to `dist/`, but none is fetched unless its glyphs appear.
  - `.kpi-value` (the hero row, `LifetimeTotals`, `GoalSeekCard`), `.m-hero-total` and `.m-hero-chip .v` are now Inter with `tabular-nums` and `white-space: nowrap`, so "5 k Kč" loses the mono gaps. The desktop total is 52px; the mobile total is 44px.
  - The hero `<dl>` is a flex row (`.kpi-grid`): the total (`.kpi-hero`) sizes to its content, and the other four share what's left.
  - `.pill` and the sampling error beside it (`.sampling-se`, "±2 в.п.") don't wrap.
  - Test: `e2e/hero-type.spec.ts` (the total is one line of Inter in EN and УКР at 1440×900 and 390×844; Inter's Cyrillic and latin-ext faces load; pills stay on one line).
- **Done (later, 2026-11-23):** steps 2, 4 and 5, so **11 is complete**.
  - **Scale** (`tokens.css`): `--fs-xs` 12 (= `--fs-min`), `--fs-sm` 13, `--fs-base` 14, `--fs-md` 16, `--fs-lg` 18, `--fs-xl` 22, `--fs-2xl` 28, `--fs-hero` 52 (the mobile shell redefines it to 44). Line heights `--lh-tight` 1.1 / `--lh-snug` 1.35 / `--lh-body` 1.5, weights `--fw-regular` … `--fw-bold`. global.css and mobile.css use only these; the half-pixel sizes are gone (12.5 → 13, 14.5 → 14, 15/15.5 → 16, 17 → 18), in the SVG charts too. `typeFloor.test.ts` now also fails on a raw `font-size` or `font-weight` outside `tokens.css`.
  - `.font-hand` is renamed `.chart-annotation` (it styles SVG captions).
  - **Mono spacing:** `fmt` puts a no-break space (U+00A0) before `k` and a suffix symbol, like Intl's group separator, so a figure can't wrap away from its unit. A `Mono Gap` `@font-face` (global.css) maps only U+00A0/U+2009/U+202F to Inter's latin file (the one Inter 400 already loads), and every mono stack, including the chart `font` constant, lists it first. "40 738 Kč" in the ledger, table cells and sheet chips lose the full-cell gaps without any call-site change.
  - **Headings:** `.page-title` (22px semibold) is the h1 on every tab; the Dashboard h1 is no longer a 12px uppercase label, and the Visuals h1 is no longer an inline 18px. Card headings (`.chart-card-title`, `.panel-title`, the "Reach your target" h2) are 16px. Body 14 → h2 16 → h1 22.
  - Test: `e2e/type-scale.spec.ts`. DESIGN.md was not written (optional `impeccable document`).

## Problems

### 1. No Cyrillic or latin-ext font (P1, verified)

- `src/main.tsx:3-9` imports only `@fontsource/inter/latin-*` and `@fontsource/jetbrains-mono/latin-*`. There is no `cyrillic` import anywhere in `src`.
- Every УКР string renders in a system fallback font while digits stay in Inter or Mono, so one line mixes two typefaces.
- Czech ř/ů and the Polish and Croatian diacritics fall back glyph by glyph.
- UA pills also wrap: "Успіх плану 63%" / "±2 в.п.".

### 2. The most important number isn't the most legible one (P2, verified in a screenshot)

- The `.kpi-value.big` hero total (36px JetBrains Mono, `global.css` around 1271) wraps to "26 236 / Kč" at 1440px inside a `minmax(140px, 1fr)` five-column grid (`DashboardView.tsx` around 113).
- JetBrains Mono gives the narrow no-break and group spaces a full cell width, so "5 k Kč" renders with wide gaps between the number, the `k` and `Kč`, and "26 236" looks gappy. This happens on both desktop and mobile.
- The page h1 is styled as a 12px uppercase label (`DashboardView.tsx` around 96-99). The detector reports `flat-type-hierarchy`: body 13px, h1 and h2 14px, a 1.08:1 step against the 1.25:1 target.

### 3. No type scale (P2)

- global.css and mobile.css use 15 distinct font sizes (12, 12.5, 13, 14, 14.5, 15, 15.5, 16, 17, 18, 22, 28, 36, 42px), plus inline `fontSize` values in components (see 05).
- `.font-hand` (`global.css:85`) is a leftover from the prototype's handwriting font and now just maps to Inter 500. Remove it or rename it.
- The detector reports `overused-font`: Inter is 60% of the text on mobile. That's acceptable for an Operate tool, so don't swap the family for novelty. If anything, a display cut for the hero only.

## Fix

1. **Fonts.**
   - Import the `latin-ext` and `cyrillic` subsets of both families (they're already in `node_modules`), or switch to `@fontsource-variable/inter`, which subsets by `unicode-range`.
   - Check the bundle and network impact. The `unicode-range` subsets only download when those glyphs are used.
   - Render the UA UI before and after.
   - Add `white-space: nowrap` on pills.
2. **Type scale tokens** in `tokens.css`: about 6 steps built on `--fs-min: 12px` (for example 12 / 13 / 15 / 18 / 24 / 48), plus line-height and weight tokens. Migrate global.css and mobile.css to them, and drop the half-pixel sizes. `typeFloor.test.ts` must still pass.
3. **Hero figures.**
   - Set the big money values in **Inter with `font-variant-numeric: tabular-nums`**. Keep JetBrains Mono for tables, inputs and ledger rows.
   - Make the total the single dominant element, about 48–56px.
   - Keep the value and its unit together with `white-space: nowrap`, and let the grid column size to its content.
4. **Mono spacing.** Where mono must keep a unit, render the gap as a narrower span, or put the unit in sans at a smaller size.
5. **Headings.** Give h1 and h2 real scale steps so the hierarchy doesn't rely on weight alone.

## Verify

- Run `typeFloor.test.ts`.
- Take before/after screenshots in EN and УКР at 1440×900 and 390×844.
- Add an e2e spec asserting that the hero total stays on one line (its bounding-box height is one line-height).
- Run `npm run ci`.

## Suggested skills

- `impeccable` with `typeset`.
- Then `impeccable` with `document`, to record the resulting scale in a DESIGN.md, which doesn't exist yet.
