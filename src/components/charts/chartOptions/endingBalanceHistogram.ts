import type { EChartsOption } from 'echarts'
import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
import type { AppState } from '../../../lib/types'
import { basisLabel, type ChartT, font, chartColors, FS_MIN } from './_shared'

const BINS = 12

/**
 * Distribution of terminal wealth: a histogram of each Monte Carlo path's ending
 * balance at life expectancy (`MonteCarloResult.endingBalances`). Values follow the
 * same real/nominal convention as the fan-chart bands — already deflated per-path
 * when `state.realMode`. Terminal wealth is heavily right-skewed, so the bins span
 * 0 → the 95th percentile and everything above lands in the final "≥ …" overflow bin
 * (otherwise a handful of lucky paths stretch the axis and flatten the bulk).
 *
 * The leftmost bin (which includes the fully-depleted paths that bottom out at 0) is
 * coloured red to read as "ran the pot dry"; the rest are the positive-bequest green.
 */
export function endingBalanceHistogramOption(
  state: AppState,
  endingBalances: number[],
  t: ChartT,
): EChartsOption {
  const currency = getCountry(state.countryId).currency
  const n = endingBalances.length
  const sorted = [...endingBalances].sort((a, b) => a - b)
  const q = (p: number) => sorted[Math.min(n - 1, Math.floor(n * p))]
  const top = Math.max(q(0.95), 1)
  const width = top / BINS

  const counts = new Array<number>(BINS).fill(0)
  for (const v of endingBalances) {
    const idx = Math.min(BINS - 1, Math.max(0, Math.floor(v / width)))
    counts[idx]++
  }

  const labels = counts.map((_, i) =>
    i === BINS - 1
      ? `≥ ${fmt.moneyShort(i * width, currency)}`
      : fmt.moneyShort(i * width, currency),
  )
  const data = counts.map((c, i) => ({
    value: c,
    itemStyle: { color: i === 0 ? chartColors.terracotta : chartColors.sage },
  }))

  return {
    grid: { left: 48, right: 24, top: 24, bottom: 70 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (raw) => {
        const params = (Array.isArray(raw) ? raw : [raw]) as {
          dataIndex: number
          value: number
        }[]
        const p = params[0]
        if (!p) return ''
        const i = p.dataIndex
        const lo = i * width
        const range =
          i === BINS - 1
            ? `≥ ${fmt.moneyShort(lo, currency)}`
            : `${fmt.moneyShort(lo, currency)} – ${fmt.moneyShort(lo + width, currency)}`
        const pct = n > 0 ? Math.round((p.value / n) * 100) : 0
        return t('charts:tooltip.histogram', { range, value: p.value, count: n, pct })
      },
    },
    xAxis: {
      type: 'category',
      data: labels,
      name: t('charts:axis.endingBalance', {
        age: state.lifeExp,
        basis: basisLabel(t, state.realMode, currency.symbol),
      }),
      nameLocation: 'middle',
      nameGap: 46,
      nameTextStyle: { fontFamily: font, fontSize: FS_MIN },
      axisLabel: { fontFamily: font, fontSize: FS_MIN, rotate: 40, interval: 0 },
    },
    yAxis: {
      type: 'value',
      name: t('charts:axis.paths'),
      nameTextStyle: { fontFamily: font, fontSize: FS_MIN },
      axisLabel: { fontFamily: font, fontSize: FS_MIN },
    },
    series: [{ type: 'bar', data, barWidth: '92%' }],
  }
}
