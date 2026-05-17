import type { EChartsOption } from 'echarts'
import { getCountry } from '../../../lib/countries'
import { cumulativeInflationFactor } from '../../../lib/inflation'
import { fmt } from '../../../lib/format'
import type { McBand } from '../../../lib/monteCarlo'
import type { AppState, Summary } from '../../../lib/types'
import { font, GRID_BOTTOM_LEGEND, xAxisAge } from './_shared'

export function monteCarloOption(
  state: AppState,
  bands: McBand[],
  summary: Summary,
): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const ages = bands.map((b) => b.age)
  const determ = summary.series
    .filter((s) => s.age <= state.retireAge)
    .map((pt) => [
      pt.age,
      state.realMode
        ? pt.total / cumulativeInflationFactor(state, country, pt.age - state.currentAge)
        : pt.total,
    ])

  return {
    grid: { left: 56, right: 72, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v) => fmt.moneyShort(Number(v), currency),
    },
    legend: {
      bottom: 8,
      left: 'center',
      data: ['P05–P95', 'P25–P75', 'Median', 'Deterministic'],
    },
    xAxis: { type: 'category', data: ages, ...xAxisAge },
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
        name: 'P05–P95',
        type: 'line',
        // Stack base = p05 so top of band is p95 (prototype polygon between p05 and p95).
        data: bands.map((b) => b.p05),
        lineStyle: { opacity: 0 },
        stack: 'band-outer',
        symbol: 'none',
        areaStyle: { opacity: 0 },
      },
      {
        name: 'P05–P95',
        type: 'line',
        data: bands.map((b) => b.p95 - b.p05),
        lineStyle: { opacity: 0 },
        stack: 'band-outer',
        symbol: 'none',
        areaStyle: { color: 'rgba(74,107,138,0.13)' },
        tooltip: { show: false },
      },
      {
        name: 'P25–P75',
        type: 'line',
        data: bands.map((b) => b.p25),
        lineStyle: { opacity: 0 },
        stack: 'band-inner',
        symbol: 'none',
        areaStyle: { opacity: 0 },
      },
      {
        name: 'P25–P75',
        type: 'line',
        data: bands.map((b) => b.p75 - b.p25),
        lineStyle: { opacity: 0 },
        stack: 'band-inner',
        symbol: 'none',
        areaStyle: { color: 'rgba(74,107,138,0.32)' },
        tooltip: { show: false },
      },
      {
        name: 'Median',
        type: 'line',
        data: bands.map((b) => b.p50),
        lineStyle: { color: '#4a6b8a', width: 2 },
        showSymbol: false,
      },
      {
        name: 'Deterministic',
        type: 'line',
        data: determ.map((d) => d[1]),
        lineStyle: { color: '#1f1d1a', type: 'dashed', width: 1 },
        showSymbol: false,
      },
    ],
  }
}
