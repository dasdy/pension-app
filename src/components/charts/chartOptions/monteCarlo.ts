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
  const determ = summary.series.map((pt) => [
    pt.age,
    state.realMode
      ? pt.total / cumulativeInflationFactor(state, country, pt.age - state.currentAge)
      : pt.total,
  ])
  const retireAgeIdx = ages.indexOf(state.retireAge)

  return {
    grid: { left: 56, right: 72, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      formatter: (raw) => {
        const params = (Array.isArray(raw) ? raw : [raw]) as {
          dataIndex: number
          seriesName?: string
          value?: unknown
          color?: string
        }[]
        if (!params.length) return ''
        const idx = params[0].dataIndex
        const b = bands[idx]
        if (!b) return ''
        const visible = new Set(params.map((p) => p.seriesName))
        const m = (v: number) => fmt.moneyShort(v, currency)
        const swatch = (color: string) =>
          `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:8px;vertical-align:middle"></span>`
        const row = (color: string, label: string, value: string) =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:24px;line-height:1.6"><span>${swatch(color)}${label}</span><b>${value}</b></div>`
        const lines: string[] = [`<div style="margin-bottom:4px">${b.age}</div>`]
        if (visible.has('P05–P95'))
          lines.push(row('rgba(74,107,138,0.55)', 'P05–P95', `${m(b.p05)} – ${m(b.p95)}`))
        if (visible.has('P25–P75'))
          lines.push(row('rgba(74,107,138,0.85)', 'P25–P75', `${m(b.p25)} – ${m(b.p75)}`))
        const median = params.find((p) => p.seriesName === 'Median')
        if (median) lines.push(row(median.color ?? '#4a6b8a', 'Median', m(b.p50)))
        const determ = params.find((p) => p.seriesName === 'Deterministic')
        if (determ) {
          const v = Number(determ.value)
          if (Number.isFinite(v)) lines.push(row(determ.color ?? '#1f1d1a', 'Deterministic', m(v)))
        }
        return lines.join('')
      },
    },
    legend: {
      bottom: 8,
      left: 'center',
      data: ['P05–P95', 'P25–P75', 'Median', 'Deterministic'],
    },
    xAxis: { type: 'category', data: ages, ...xAxisAge },
    yAxis: {
      type: 'value',
      name: 'portfolio balance',
      nameLocation: 'middle',
      nameGap: 48,
      nameTextStyle: { fontFamily: font, fontSize: 11, color: '#8a7f6a' },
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
        ...(retireAgeIdx >= 0
          ? {
              markLine: {
                symbol: ['none', 'none'],
                silent: true,
                lineStyle: { color: '#8a7f6a', type: 'dashed', width: 1 },
                label: {
                  formatter: 'retirement',
                  position: 'insideEndTop',
                  fontFamily: font,
                  fontSize: 10,
                  color: '#8a7f6a',
                },
                data: [{ xAxis: retireAgeIdx }],
              },
            }
          : {}),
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
