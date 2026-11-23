# 08: Chart legends, labels and colours misreport the data (P1)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23 (`.impeccable/critique/2026-11-23T06-33-45Z__src.md`).

## Problem

In an Operate-mode money tool, a legend that disagrees with its marks undermines every figure near it. Desktop shows these problems at 1440×900 on the Visuals tab (CZ defaults).

### Legend swatches use ECharts' default palette (verified in a screenshot)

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

### Two products share an accent (verified)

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

1. **Chart theme.** Register one ECharts theme in `chartOptions/_shared.ts`:
   - `color` palette from `chartColors`
   - `legend.icon: 'roundRect'`
   - sans font, and `FS_MIN` for labels

   Pass it through `components/charts/EChart.tsx`. Then set `itemStyle.color` explicitly on every band, line and area series so the legend matches the marks. Mirror any new colours in `tokens.css` (the CLAUDE.md rule).

2. **Distinct product hues.** Give Dluhopisy (or Život. poj) its own accent, for example a muted teal.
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
5. **Drawdown-area and dual-axis fixes**, as described above.
6. **Path-count copy (done 2026-11-23).** The SWR line now says "estimated on a separate sample of {{count}} paths, so rounded to ±0.5pp". Change the SWR copy in both `en` and `uk` catalogs. `parity.test.ts` must pass, and uk needs the `_one/_few/_many/_other` plural forms.

## Verify

- Add or extend an e2e spec (import from `./coverage-fixture`). Render Visuals at 1440×900 and 390×844, and assert that the legend item colours match the series colours. The ECharts instance is available via `echarts.getInstanceByDom`. Screenshot the Sankey and tornado.
- Run `npm run screenshots:chrome` before and after.
- Run `npm run ci`.

## Suggested skills

- `impeccable` with `polish`, scoped to `src/components/charts`.
- `dataviz`: for the theme, palette and label rules.
