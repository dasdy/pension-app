# 08: Chart legends, labels and colours misreport the data (P1)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23 (`.impeccable/critique/2026-11-23T06-33-45Z__src.md`).

## Status (2026-11-23)

- **Done:** fix steps 1 (chart theme and legend colours), 2 (distinct product accents), the drawdown half of 5, and 6 (path-count copy).
  - `chartTheme` in `chartOptions/_shared.ts` is passed to every chart by `EChart.tsx`: brand palette, `roundRect` legend icons, sans legend text at `FS_MIN`. The Monte Carlo and compound-wedge series set `itemStyle.color` explicitly.
  - The accent audit found 7 collisions in 5 countries, not just CZ: cz insurance/bonds, uk isa/gia and savings/gilts, de ruerup/brokerage, pt fundopensao/brokerage, es planempleo/segurovida. Two new fills fix them: `--teal` `#36a2b4` and `--umber` `#665430`. Both were picked with the `dataviz` palette validator for the largest CVD and normal-vision separation from the existing six hues (ΔE 8.2 and 7.5). The validator still fails the palette as a whole because of older pairs (`--gray`/`--blue` ΔE 5.4, `--sage`/`--terracotta` deutan 2.6). That's a palette decision for [10](10-colour-roles.md).
  - The drawdown fix is in the compound wedge (the chart with a "Contributions" area), not "Portfolio over your lifetime": contributions are clipped to `min(contributions, total)` after retirement.
  - Tests: `src/lib/countries/accents.test.ts`, `compoundWedge.test.ts` (stack never exceeds total; legend series carry colours), `e2e/chart-legend-colours.spec.ts` (legend icon fills; no ECharts default-palette colour in any chart at 1440×900 or 390×844). `e2e/monte-carlo-legend.spec.ts` now counts only visible, plot-wide band paths.
- **Done (later on 2026-11-23):** 4 (tornado labels), together with the tornado half of [10](10-colour-roles.md) step 5 (a cue that doesn't rely on colour).
  - Desktop (`SensitivityTornado.tsx`): each half has a `.tornado-track` that leaves a gutter on its outer edge. The gutter width is `--tornado-gutter`, set per row from `tornadoGutterCh()` (`tornadoFormat.ts`): the longest formatted value in `ch` of the mono value font, plus 1. A value label sits 6px past its bar end, away from zero, and so never overlaps its bar or crosses the axis. Row labels live in `.tornado-label`, which has 14px right padding and wraps inside the 200px column.
  - `MobileTornado` needed no label change. Its labels already sit above the track and its values below it.
  - Tests: `e2e/tornado-labels.spec.ts` checks the geometry at 1440 and 1024 for both metrics and for uk at 1024, and saves screenshots. `e2e/tornado-parity.spec.ts` now measures the full bar scale against `.tornado-track` instead of the whole half.
- **Done (still later on 2026-11-23):** 3 (Sankey labels) and the dual-axis half of 5. **Package 08 is complete.**
  - Sankey: `stackColumn()` in `sankeyLayout.ts` stacks the products and income columns. Node heights stay proportional to value. Only the gaps grow, so each node's top is at least `LABEL_SLOT_H` (36) below the previous one. The scale is the largest that still fits, found by bisection. The small right-column nodes now fan out to their own label slots, so no leader lines are needed. The columns moved right (salary 80 → 210, products 460 → 560, income 920 → 960) because the right-aligned salary labels need about 180 units in uk.
  - `MobileSankey` names its nodes in an HTML legend below the SVG, so it never had the collision.
  - Dual axis (`stackedPortfolio.ts`): both axes are named at the top ("Balance (Kč)", "Monthly (Kč)"), every right-hand tick reads "60 k/mo", and `alignTicks` puts the right ticks on the shared gridlines. The gross-salary line was `chartColors.blue`, which is the first product's accent in 9 of 11 countries, so its legend swatch matched "Stocks". It's now `chartColors.ink`. The salary series stays.
  - Tests: `sankeyLayout.test.ts` (label room for every country in real and nominal mode, `stackColumn` proportions and slots), `stackedPortfolio.test.ts` (axis names, `/mo` ticks, `alignTicks`, overlay lines never share a product accent in any country), `e2e/sankey-labels.spec.ts` (no text clipped or overlapping: cz at 1440 and 1024, uk at 1024, the UK profile at 1440, and the mobile captions), and `e2e/portfolio-dual-axis.spec.ts` (1440 and 390).
- **Follow-up done (2026-11-23, user's choice: counter-scale plus a narrow swap):** the desktop Sankey used a fixed 1180-unit `viewBox` scaled to the card width, so its 12-unit text rendered at about 9.8px at 1440 and about 5.5px at 1024.
  - `MoneyFlowSankey` now measures its card (`hooks/useElementWidth.ts`) and draws the SVG 1:1 at that width, capped at `W` (1180) and centred beyond it. Text is therefore always the 12px it is written as.
  - `computeSankeyLayout(state, summary, width)` places the columns with `sankeyColumns(width)`. The label room is fixed in px: 210 left of the salary node, 220 right of the income node, and at least 330 between the products node and the income column. At 1180 the geometry is unchanged.
  - Below `SANKEY_MIN_W` (898), the card renders `MobileSankey` instead (`data-chart="money-flow-sankey-narrow"`, its SVG capped at 400px). That covers 1024 and 1280 viewports; 1440 gets the wide layout at about 963px.
  - The bottom captions are anchored to the products column (one ends left of it, the other starts right of it), so they can't meet at narrow widths. `minHeight: 460` is gone.
  - Tests: `sankeyLayout.test.ts` (column room at 898, 963 and 1180; every country's ribbons inside the viewBox). `e2e/sankey-labels.spec.ts` checks rendered text ≥ 12px at 1440 (en and uk) and 1920, and the stacked layout at 1024 and 1280.

## Problem

In an Operate-mode money tool, a legend that disagrees with its marks undermines every figure near it. Desktop shows these problems at 1440×900 on the Visuals tab (CZ defaults).

### Legend swatches use ECharts' default palette (verified in a screenshot) — done

- **Monte Carlo fan chart** (`chartOptions/monteCarlo.ts` around 106-160):
  - The P05–P95 legend dot is bright blue and P25–P75 is lime green, but both bands are drawn slate grey.
  - "Deterministic" is orange in the legend, but the line is black and dashed.
- **Compound-growth wedge** (`chartOptions/compoundWedge.ts` around 106-122): "Contributions" shows a royal-blue line and "Growth" a lime line in the legend.
- **Cause:** these series set only `areaStyle.color` / `lineStyle.color`, never `itemStyle.color`. ECharts builds legend icons from `itemStyle`, so it falls back to its default palette. Neither file contains `itemStyle` (verified by grep).
- The legend icon is the default line-plus-circle everywhere.

### Sankey label collisions (verified in a screenshot)

- **Right column ("Income @ 53"):** the labels for DPS, Stav. spoř, Život. poj, Dluhopisy, Deposits and State pension print on top of each other and can't be read. Small nodes are only a few px tall, but each label is two lines.
- **Left column:** labels are clipped at the card edge ("tate bonus", "o invested", "2 k Kč gross").
- Files: `MoneyFlowSankey.tsx`, with layout maths in `src/lib/sankeyLayout.ts` (`computeSankeyLayout`, unit-tested). `MobileSankey` is a separate component. Check whether the mobile version has the same problem at 390px.

### Tornado labels

- Value labels such as "-136 k Kč" extend past the bar ends and across the zero axis.
- The long row label "Hold contributions flat (vs inflation-linked)" wraps into the bar area. This is also listed in [07 § Desktop layout](07-ux-perf-misc.md).

### Two products share an accent (verified) — done

- `src/lib/countries/cz.ts:222` and `:239` both use `accent: '#8a6a9c'` (Život. poj and Dluhopisy).
- The donut, legends, Sankey nodes and product headers therefore can't tell them apart.
- Check the other country files for duplicate accents too, for example with a unit test asserting unique accents per country.

### Smaller chart truth issues

- **"Portfolio over your lifetime":** the "Contributions" area stays flat at about 1.04M after retirement and runs past the "Total" line as the pot depletes. It reads as money that survives depletion. Either clip contributions to `min(contributions, total)` in drawdown, or end the area at retirement.
- **Same chart, dual axis:** gross salary is plotted on the right axis, but its line lines up visually with about 1.8M on the left axis. Label the right axis clearly, colour it to match its series, or drop the salary series.
- **Path-count copy (done 2026-11-23, with [09](09-headline-tone.md)):** the SWR line said "±0.5pp Monte-Carlo noise at 200 paths" (`charts.json:561-562`) directly under "…in only 63% of 1000 simulated paths".
  - The copy is accurate: SWR runs its own 200-path search (`PlanSuccessReadout.tsx:29`, `swrPaths`).
  - It still reads as a bug. Either say "SWR is estimated on a separate 200-path sample", or drop the path count from the SWR line.

## Fix

1. **Chart theme (done 2026-11-23).** Register one ECharts theme in `chartOptions/_shared.ts`:
   - `color` palette from `chartColors`
   - `legend.icon: 'roundRect'`
   - sans font, and `FS_MIN` for labels

   Pass it through `components/charts/EChart.tsx`. Then set `itemStyle.color` explicitly on every band, line and area series so the legend matches the marks. Mirror any new colours in `tokens.css` (the CLAUDE.md rule).

2. **Distinct product hues (done 2026-11-23).** Give Dluhopisy (or Život. poj) its own accent, for example a muted teal.
   - Product accents are fills. Text uses `accentInk()` / `accentHeader()` (`src/lib/contrast.ts`).
   - `tokens.contrast.test.ts` and the contrast helpers must still pass.
   - Add a unit test that no country repeats an accent.
3. **Sankey labels.**
   - Enforce a minimum label spacing in `sankeyLayout.ts`: push labels apart, or collapse nodes below a height threshold into a "+3 smaller" group listed beside the column.
   - Keep labels inside the card (right-align the left-column labels inside the plot area, or add left padding).
   - Extend `sankeyLayout.test.ts` to cover label separation.
4. **Tornado.**
   - Place value labels just outside the bar ends, on the side away from zero, and reserve gutter width for them.
   - Truncate or wrap long row labels inside a fixed label column.
   - Do the same in `MobileTornado` (shared helper from package 01).
5. **Drawdown-area and dual-axis fixes**, as described above. The drawdown clip is done (2026-11-23). The dual axis is open.
6. **Path-count copy (done 2026-11-23).** The SWR line now says "estimated on a separate sample of {{count}} paths, so rounded to ±0.5pp". Change the SWR copy in both `en` and `uk` catalogs. `parity.test.ts` must pass, and uk needs the `_one/_few/_many/_other` plural forms.

## Verify

- Add or extend an e2e spec (import from `./coverage-fixture`). Render Visuals at 1440×900 and 390×844, and assert that the legend item colours match the series colours. The ECharts instance is available via `echarts.getInstanceByDom`. Screenshot the Sankey and tornado.
- Run `npm run screenshots:chrome` before and after.
- Run `npm run ci`.

## Suggested skills

- `impeccable` with `polish`, scoped to `src/components/charts`.
- `dataviz`: for the theme, palette and label rules.
