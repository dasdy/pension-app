import type { EChartsOption } from 'echarts'
import { calc } from '../../../lib/calc'
import { getCountry } from '../../../lib/countries'
import { cumulativeInflationFactor } from '../../../lib/inflation'
import { fmt } from '../../../lib/format'
import type { AppState, PickedSummary } from '../../../lib/types'
import { type ChartT, font, GRID_BOTTOM_LEGEND, xAxisAge, chartColors, FS_MIN } from './_shared'

function getContribTrack(state: AppState) {
  const country = getCountry(state.countryId)
  let cumNominal = Object.values(state.products).reduce((a, p) => a + (p.initialBalance ?? 0), 0)
  const out: { age: number; cum: number }[] = []
  /** In real mode, freeze displayed cumulative contributions after retirement (no new flows). */
  let realCumAtRetire: number | null = null

  for (let y = 0; y <= state.lifeExp - state.currentAge; y++) {
    const age = state.currentAge + y
    let cum = cumNominal / (state.realMode ? cumulativeInflationFactor(state, country, y) : 1)
    if (age === state.retireAge && state.realMode) realCumAtRetire = cum
    if (age > state.retireAge && state.realMode && realCumAtRetire != null) {
      cum = realCumAtRetire
    }
    out.push({ age, cum })
    if (age < state.retireAge) {
      cumNominal += calc.annualInvestedForYear(state, y)
    }
  }
  return out
}

export interface CompoundGrowthSplit {
  /** Cumulative money put in by the retirement date. */
  contributions: number
  /** Everything above contributions in the pot at retirement (compound growth). */
  growth: number
  /** Projected pot at retirement (contributions + growth). */
  total: number
  /** Growth as a percentage of the pot, 0–100. */
  growthPct: number
}

/**
 * The contributions-vs-growth split of the projected pot **at retirement** — the same
 * decomposition the compound-wedge chart draws (cumulative contributions vs everything
 * stacked above), surfaced as numbers for a headline readout so the two can't drift.
 * Real/nominal follows `state.realMode` automatically: `getContribTrack` deflates its
 * track and `picked.series` is already deflated by `calc.pick` in real mode.
 */
export function compoundGrowthSplit(state: AppState, picked: PickedSummary): CompoundGrowthSplit {
  const contribByAge = new Map(getContribTrack(state).map((c) => [c.age, c.cum]))
  const total = picked.series.find((pt) => pt.age === state.retireAge)?.total ?? 0
  const contributions = contribByAge.get(state.retireAge) ?? 0
  const growth = Math.max(0, total - contributions)
  const growthPct = total > 0 ? (growth / total) * 100 : 0
  return { contributions, growth, total, growthPct }
}

export function compoundWedgeOption(
  state: AppState,
  picked: PickedSummary,
  t: ChartT,
): EChartsOption {
  const currency = getCountry(state.countryId).currency
  const contrib = getContribTrack(state)
  const series = picked.series
  const contribByAge = new Map(contrib.map((c) => [c.age, c.cum]))
  const agesAxis = series.map((pt) => pt.age)
  const retireIdx = agesAxis.indexOf(state.retireAge)
  // Same as stackedPortfolioOption: `stack` on a `value` x-axis does not accumulate layers —
  // series overlap, so the wedge looks wrong while tooltips still show correct y-values.
  // After retirement the cumulative-contributions track stays flat while drawdown shrinks the pot,
  // so clip it to the total: the stack top must never run past the Total line (a depleted pot
  // has no contributions left in it either).
  const contribY = series.map((s) => {
    const c = contribByAge.get(s.age) ?? 0
    return s.age > state.retireAge ? Math.min(c, Math.max(0, s.total)) : c
  })
  const totalY = series.map((s) => s.total)
  const names = {
    contributions: t('charts:series.contributions'),
    growth: t('charts:series.growth'),
    total: t('charts:series.total'),
  }
  const growthY = series.map((s, i) => {
    const c = contribY[i] ?? 0
    return Math.max(0, s.total - c)
  })

  return {
    grid: { left: 56, right: 16, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: { trigger: 'axis', valueFormatter: (v) => fmt.moneyShort(Number(v), currency) },
    legend: { data: [names.contributions, names.growth, names.total], bottom: 8, left: 'center' },
    xAxis: {
      type: 'category',
      data: agesAxis,
      boundaryGap: false,
      ...xAxisAge(t),
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        fontFamily: font,
        fontSize: FS_MIN,
        formatter: (v: number) => fmt.numberShort(v, currency.locale),
      },
    },
    series: [
      {
        name: names.contributions,
        type: 'line',
        stack: 'wedge',
        areaStyle: { color: chartColors.terracotta, opacity: 0.7 },
        itemStyle: { color: chartColors.terracotta },
        showSymbol: false,
        data: contribY,
      },
      {
        name: names.growth,
        type: 'line',
        stack: 'wedge',
        areaStyle: { color: chartColors.sage, opacity: 0.6 },
        itemStyle: { color: chartColors.sage },
        showSymbol: false,
        data: growthY,
      },
      {
        name: names.total,
        type: 'line',
        showSymbol: false,
        lineStyle: { color: chartColors.ink, width: 1.2 },
        itemStyle: { color: chartColors.ink },
        data: totalY,
      },
      ...(retireIdx >= 0
        ? [
            {
              type: 'line' as const,
              tooltip: { show: false },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: chartColors.terracotta, type: 'dashed' as const },
                data: [
                  {
                    xAxis: retireIdx,
                    label: {
                      formatter: t('charts:shared.retirement'),
                      color: chartColors.terracottaInk,
                      fontFamily: font,
                      fontSize: FS_MIN,
                    },
                  },
                ],
              },
              data: [],
            },
          ]
        : []),
    ],
  }
}
