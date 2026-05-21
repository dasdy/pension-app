import type { EChartsOption } from 'echarts'
import { calc } from '../../../lib/calc'
import { getCountry } from '../../../lib/countries'
import { cumulativeInflationFactor } from '../../../lib/inflation'
import { fmt } from '../../../lib/format'
import type { AppState, PickedSummary } from '../../../lib/types'
import { font, GRID_BOTTOM_LEGEND, xAxisAge } from './_shared'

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

export function compoundWedgeOption(state: AppState, picked: PickedSummary): EChartsOption {
  const currency = getCountry(state.countryId).currency
  const contrib = getContribTrack(state)
  const series = picked.series
  const contribByAge = new Map(contrib.map((c) => [c.age, c.cum]))
  const agesAxis = series.map((pt) => pt.age)
  const retireIdx = agesAxis.indexOf(state.retireAge)
  // Same as stackedPortfolioOption: `stack` on a `value` x-axis does not accumulate layers —
  // series overlap, so the wedge looks wrong while tooltips still show correct y-values.
  const contribY = series.map((s) => contribByAge.get(s.age) ?? 0)
  const totalY = series.map((s) => s.total)
  const growthY = series.map((s, i) => {
    const c = contribY[i] ?? 0
    return Math.max(0, s.total - c)
  })

  return {
    grid: { left: 56, right: 16, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: { trigger: 'axis', valueFormatter: (v) => fmt.moneyShort(Number(v), currency) },
    legend: { data: ['Contributions', 'Growth', 'Total'], bottom: 8, left: 'center' },
    xAxis: {
      type: 'category',
      data: agesAxis,
      boundaryGap: false,
      ...xAxisAge,
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        fontFamily: font,
        fontSize: 10,
        formatter: (v: number) => fmt.numberShort(v),
      },
    },
    series: [
      {
        name: 'Contributions',
        type: 'line',
        stack: 'wedge',
        areaStyle: { color: '#c8553d', opacity: 0.7 },
        showSymbol: false,
        data: contribY,
      },
      {
        name: 'Growth',
        type: 'line',
        stack: 'wedge',
        areaStyle: { color: '#6b8e4e', opacity: 0.6 },
        showSymbol: false,
        data: growthY,
      },
      {
        name: 'Total',
        type: 'line',
        showSymbol: false,
        lineStyle: { color: '#1f1d1a', width: 1.2 },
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
                lineStyle: { color: '#c8553d', type: 'dashed' as const },
                data: [
                  {
                    xAxis: retireIdx,
                    label: {
                      formatter: 'retirement',
                      color: '#c8553d',
                      fontFamily: font,
                      fontSize: 11,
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
