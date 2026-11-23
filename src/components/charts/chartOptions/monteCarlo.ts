import type { EChartsOption } from 'echarts'
import { getCountry } from '../../../lib/countries'
import { cumulativeInflationFactor } from '../../../lib/inflation'
import { fmt } from '../../../lib/format'
import type { McBand } from '../../../lib/monteCarlo'
import type { AppState, Summary } from '../../../lib/types'
import { type ChartT, font, GRID_BOTTOM_LEGEND, xAxisAge, chartColors, FS_MIN } from './_shared'

export function monteCarloOption(
  state: AppState,
  bands: McBand[],
  summary: Summary,
  t: ChartT,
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
  // Band labels are percentile symbols (not translated); line names are. The tooltip keys off
  // series ids so it never compares translated text.
  const OUTER = 'P05–P95'
  const INNER = 'P25–P75'
  const medianName = t('charts:series.median')
  const determName = t('charts:series.deterministic')

  return {
    grid: { left: 56, right: 72, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      formatter: (raw) => {
        const params = (Array.isArray(raw) ? raw : [raw]) as {
          dataIndex: number
          seriesId?: string
          value?: unknown
          color?: string
        }[]
        if (!params.length) return ''
        const idx = params[0].dataIndex
        const b = bands[idx]
        if (!b) return ''
        const visible = new Set(params.map((p) => p.seriesId))
        const m = (v: number) => fmt.moneyShort(v, currency)
        const swatch = (color: string) =>
          `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};margin-right:8px;vertical-align:middle"></span>`
        const row = (color: string, label: string, value: string) =>
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:24px;line-height:1.6"><span>${swatch(color)}${label}</span><b>${value}</b></div>`
        const lines: string[] = [`<div style="margin-bottom:4px">${b.age}</div>`]
        if (visible.has('outer'))
          lines.push(row(chartColors.bandOuterSwatch, OUTER, `${m(b.p05)} – ${m(b.p95)}`))
        if (visible.has('inner'))
          lines.push(row(chartColors.bandInnerSwatch, INNER, `${m(b.p25)} – ${m(b.p75)}`))
        const median = params.find((p) => p.seriesId === 'median')
        if (median) lines.push(row(median.color ?? chartColors.blue, medianName, m(b.p50)))
        const determ = params.find((p) => p.seriesId === 'deterministic')
        if (determ) {
          const v = Number(determ.value)
          if (Number.isFinite(v)) lines.push(row(determ.color ?? chartColors.ink, determName, m(v)))
        }
        return lines.join('')
      },
    },
    legend: {
      bottom: 8,
      left: 'center',
      data: [OUTER, INNER, medianName, determName],
    },
    xAxis: { type: 'category', data: ages, ...xAxisAge(t) },
    yAxis: {
      type: 'value',
      name: t('charts:axis.portfolioBalance'),
      nameLocation: 'middle',
      nameGap: 48,
      nameTextStyle: { fontFamily: font, fontSize: FS_MIN, color: chartColors.muted },
      axisLabel: {
        fontFamily: font,
        fontSize: FS_MIN,
        formatter: (v: number) => fmt.numberShort(v, currency.locale),
      },
    },
    series: [
      {
        id: 'outer',
        name: OUTER,
        type: 'line',
        // Legend icon + tooltip marker; the band itself is the areaStyle fill.
        itemStyle: { color: chartColors.bandOuterSwatch },
        // Stack base = p05 so top of band is p95 (prototype polygon between p05 and p95).
        data: bands.map((b) => b.p05),
        lineStyle: { opacity: 0 },
        stack: 'band-outer',
        symbol: 'none',
        areaStyle: { opacity: 0 },
      },
      {
        id: 'outerSpan',
        name: OUTER,
        type: 'line',
        itemStyle: { color: chartColors.bandOuterSwatch },
        data: bands.map((b) => b.p95 - b.p05),
        lineStyle: { opacity: 0 },
        stack: 'band-outer',
        symbol: 'none',
        areaStyle: { color: chartColors.bandOuter },
        tooltip: { show: false },
      },
      {
        id: 'inner',
        name: INNER,
        type: 'line',
        // Legend icon + tooltip marker; the band itself is the areaStyle fill.
        itemStyle: { color: chartColors.bandInnerSwatch },
        data: bands.map((b) => b.p25),
        lineStyle: { opacity: 0 },
        stack: 'band-inner',
        symbol: 'none',
        areaStyle: { opacity: 0 },
      },
      {
        id: 'innerSpan',
        name: INNER,
        type: 'line',
        itemStyle: { color: chartColors.bandInnerSwatch },
        data: bands.map((b) => b.p75 - b.p25),
        lineStyle: { opacity: 0 },
        stack: 'band-inner',
        symbol: 'none',
        areaStyle: { color: chartColors.bandInner },
        tooltip: { show: false },
      },
      {
        id: 'median',
        name: medianName,
        type: 'line',
        data: bands.map((b) => b.p50),
        lineStyle: { color: chartColors.blue, width: 2 },
        itemStyle: { color: chartColors.blue },
        showSymbol: false,
        ...(retireAgeIdx >= 0
          ? {
              markLine: {
                symbol: ['none', 'none'],
                silent: true,
                lineStyle: { color: chartColors.muted, type: 'dashed', width: 1 },
                label: {
                  formatter: t('charts:shared.retirement'),
                  position: 'insideEndTop',
                  fontFamily: font,
                  fontSize: FS_MIN,
                  color: chartColors.muted,
                },
                data: [{ xAxis: retireAgeIdx }],
              },
            }
          : {}),
      },
      {
        id: 'deterministic',
        name: determName,
        type: 'line',
        data: determ.map((d) => d[1]),
        lineStyle: { color: chartColors.ink, type: 'dashed', width: 1 },
        itemStyle: { color: chartColors.ink },
        showSymbol: false,
      },
    ],
  }
}
