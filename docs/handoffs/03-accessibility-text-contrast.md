# 03: Small text and low contrast (P1)

> **Done 2026-11-23** (commit `b3b37de`). All text is at least 12px, chart annotations included (strict floor chosen by the user; guarded by `src/styles/typeFloor.test.ts`). `--*-ink` text tokens (`tokens.contrast.test.ts`), `accentHeader`/`accentInk` in `src/lib/contrast.ts`, and axe scans for the Visuals, Assumptions and FAQ tabs and the mobile menu. Re-run of `impeccable detect`: mobile 105 → 18 findings and desktop 41 → 7, none of them tiny-text, undersized-ui-text or low-contrast.

Shared rules: [README.md](README.md). Overlay and focus problems are in [04-overlays-dialogs.md](04-overlays-dialogs.md).

## Evidence

Found by `impeccable detect` URL scans on 2026-11-22. The design review agreed independently.

| Page scanned                | Findings                                                  |
| --------------------------- | --------------------------------------------------------- |
| Desktop dashboard, 1440×900 | 41                                                        |
| Mobile, 390×844             | 105 (68 undersized-ui-text, 9 tiny-text, 11 low-contrast) |
| Inputs tab                  | 26                                                        |
| Visuals tab                 | 73                                                        |

Desktop sidebar findings repeat on every tab, so count them once.

Re-run the scans like this: start Vite, then run `../.claude/skills/impeccable/scripts/impeccable detect --json http://localhost:<port>/ --viewport 390x844`, and again with `1440x900`. `detect` cannot switch tabs. The tab lives only in the Zustand store, under localStorage key `pension-app-state-v2`, field `activeTab`.

### Text under 12px

| Element                                         | Size   | Where                                                               |
| ----------------------------------------------- | ------ | ------------------------------------------------------------------- |
| `.m-year-age-label` ("age")                     | 9px    | `MobileYearList.tsx`                                                |
| `.m-tornado-deltas`                             | 10.5px | `MobileTornado.tsx` (28 findings)                                   |
| Tornado axis captions                           | 9.5px  | `MobileTornado.tsx`                                                 |
| Percentile strip headers ("5th … 95th")         | 10px   | `McIncomeReadout`, `EndingWealthReadout`, `RetirementWealthReadout` |
| `.rate-kpi-label`                               | 10px   | `global.css:819`                                                    |
| `.rate-slider-axis-caption`                     | 10px   | `global.css:1051`, `:1057`                                          |
| `.derived-breakdown` spans and glossary links   | 10.5px | `global.css:736`                                                    |
| `.product-note`, `.product-cap-readout`         | 11px   | `global.css:586`, `:676`                                            |
| `.compare-badge`                                | 10px   | `global.css:1551`                                                   |
| `.mc-meta-col h3` and CrisisPanel table headers | 10px   | `CrisisPanel.tsx`                                                   |
| `.m-hero-chip .l`                               | 10.5px | `MobileHero.tsx`                                                    |
| Mode-delta "Today's Kč / Future Kč" headers     | 10px   | `ModeDeltaReadout.tsx`                                              |

There are also 68 numeric `fontSize` values written inline in JSX. Those are counted in [05-styling-system-primitives.md](05-styling-system-primitives.md).

### Contrast failures (the text is small, so the large-text 3:1 exemption does not apply)

| Element                 | Colours                     | Ratio             | Used in                                                        |
| ----------------------- | --------------------------- | ----------------- | -------------------------------------------------------------- |
| `.compare-card-header`  | white on `--amber` #d9a441  | **2.2:1** (worst) |                                                                |
| `.pill-good`            | `--sage` #6b8e4e on #edf1ea | 3.3:1             | StrategyComparison, WithdrawalModeComparison, BenefitCapGauges |
| `.m-roadmap-leg-phase`  | sage                        | 3.4:1             |                                                                |
| `.compare-badge`        | sage on #faf8f3             | 3.5:1             | `DashboardView.tsx`                                            |
| `.compare-card-header`  | white on sage               | 3.7:1             |                                                                |
| `span.m-sankey-bonus`   | sage on white               | 3.7:1             | class probably built dynamically                               |
| `.pill-info`            | `--blue` #4a6b8a on #e0ddd6 | 4.1:1             |                                                                |
| `h3.crisis-title`       | #c8553d on #fdf8f7          | 4.1:1             |                                                                |
| `.compare-card-header`  | white on #c8553d            | 4.4:1             | borderline                                                     |
| `.m-roadmap-stop-label` |                             | 4.4:1             | borderline                                                     |

Token ratios on paper: `--sage` 3.75:1, `--terracotta` 4.35:1 (3.74:1 on `--bg-2`), `--amber` 2.25:1.

## Fix

1. Set a 12px minimum for UI text. Dense chart annotations may go down to 11px if they are not essential information. That is a design decision, so ask the user.
2. Add text-safe tokens in `src/styles/tokens.css`, for example `--sage-ink`, `--terracotta-ink` and `--blue-ink`, darkened to at least 4.5:1 on `--bg`, `--bg-2` and white. Use them wherever these colours are text. Keep the original hues for fills.
3. The amber header needs dark text, or a darker amber fill.
4. Extend `e2e/accessibility.spec.ts` (axe) to cover the mobile viewport and the Visuals tab, if it doesn't already.

## Known false positives (ignore)

- `repeating-stripes-gradient` at `global.css:897` and `:1089`: the intentional hatched "unallocated" segment.
- `cramped-padding` on `.tornado-half`: the bars meet at the centre line.
- Most `nested-cards` hits: tinted inner panels.
- `overused-font` (Inter) and `cream-palette`: brand choices.

## Suggested skills

- `impeccable` with `typeset`: the size scale. This overlaps with the type tokens in package 05; do them together if possible.
- `impeccable` with `colorize` or `audit`: contrast tokens.
- `impeccable` with `polish`: final pass.
