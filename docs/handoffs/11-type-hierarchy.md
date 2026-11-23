# 11: Type hierarchy, the hero number and Cyrillic fonts (P1 for fonts, P2 for the rest)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23.

This package **supersedes** two items elsewhere:

- [07 § Fonts](07-ux-perf-misc.md), raised to P1 here.
- [07 § Desktop layout → Hero KPI wrap](07-ux-perf-misc.md).

It is the type half of [05 § Tokens](05-styling-system-primitives.md). Do the type scale here; 05 keeps primitives, spacing, radius, z-index and breakpoints. Desktop layout structure stays as it is (user, 2026-11-23).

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
