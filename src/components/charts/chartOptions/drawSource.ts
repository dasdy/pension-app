import type { EChartsOption } from 'echarts'
import { productShortName } from '../../../i18n/countryText'
import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
import type { AppState, PickedSummary } from '../../../lib/types'
import { type ChartT, font, GRID_BOTTOM_LEGEND, xAxisAge, chartColors, FS_MIN } from './_shared'

/**
 * Per-year draw-source chart: a stacked area over the retirement years showing which
 * product funds each year's spending (monthly draw). Fed by `SeriesPoint.draws`, which
 * records the *actual* gross drawn from each product under the active withdrawal
 * sequencing strategy — so under `taxableFirst` / `taxEfficient` one wrapper drains and
 * hands off to the next, a handoff that is NOT visible in the retirement-date balance
 * split (`retirementFvPie`). Values follow real/nominal from `picked` (its `series` is
 * already deflated in real mode).
 */
export function drawSourceOption(state: AppState, picked: PickedSummary, t: ChartT): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const rows = picked.series.filter((pt) => pt.phase === 'drawdown')
  const agesAxis = rows.map((pt) => pt.age)

  const productSeries = country.products.map((p) => ({
    name: productShortName(t, p),
    type: 'line' as const,
    stack: 'draw',
    areaStyle: { opacity: 0.75 },
    lineStyle: { width: 0.5 },
    showSymbol: false,
    color: p.accent,
    data: rows.map((pt) => (pt.draws?.[p.key] ?? 0) / 12),
  }))

  return {
    grid: { left: 56, right: 24, top: 20, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const items = Array.isArray(params) ? params : params ? [params] : []
        return items
          .filter((p) => p.value != null && Number.isFinite(Number(p.value)) && Number(p.value) > 0)
          .map((p) => {
            const marker = typeof p.marker === 'string' ? p.marker : ''
            return `${marker}${p.seriesName}: ${t('charts:shared.perMonth', { amount: fmt.moneyShort(Number(p.value), currency) })}`
          })
          .join('<br/>')
      },
    },
    legend: { bottom: 8, type: 'scroll', left: 'center' },
    xAxis: {
      type: 'category',
      data: agesAxis,
      boundaryGap: false,
      ...xAxisAge(t),
    },
    yAxis: {
      type: 'value',
      name: t('charts:axis.perMonth', { symbol: currency.symbol }),
      nameTextStyle: { fontFamily: font, fontSize: FS_MIN },
      axisLabel: {
        fontFamily: font,
        fontSize: FS_MIN,
        formatter: (v: number) => fmt.numberShort(v, currency.locale),
      },
      splitLine: { lineStyle: { type: 'dashed', color: chartColors.hair } },
    },
    series: productSeries,
  }
}
