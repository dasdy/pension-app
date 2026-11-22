import type { EChartsOption } from 'echarts'
import { survivalByAge } from '../../../lib/survival'
import type { AppState } from '../../../lib/types'
import { type ChartT, font, xAxisAge, chartColors, FS_MIN } from './_shared'

/**
 * Survival curve: % of Monte Carlo paths whose portfolio still has money at each
 * retirement age, built from `depletionAges` (null = survived to lifeExp). The
 * final point equals the MC `successRate`. Portfolio-only — state pension is not
 * in these paths, matching the fan chart's framing.
 */
export function survivalCurveOption(
  state: AppState,
  depletionAges: (number | null)[],
  N: number,
  t: ChartT,
): EChartsOption {
  const points = survivalByAge(depletionAges, state.retireAge, state.lifeExp)
  const ages = points.map((p) => p.age)

  return {
    grid: { left: 52, right: 24, top: 24, bottom: 48 },
    tooltip: {
      trigger: 'axis',
      formatter: (raw) => {
        const params = (Array.isArray(raw) ? raw : [raw]) as { dataIndex: number }[]
        const p = points[params[0]?.dataIndex ?? -1]
        if (!p) return ''
        const pct = Math.round(p.fraction * 100)
        return `<div style="margin-bottom:4px">${t('charts:tooltip.survivalAge', { age: p.age })}</div>${t('charts:tooltip.survival', { pct, count: N })}`
      },
    },
    xAxis: { type: 'category', data: ages, ...xAxisAge(t) },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      name: t('charts:axis.withMoneyLeft'),
      nameLocation: 'middle',
      nameGap: 38,
      nameTextStyle: { fontFamily: font, fontSize: FS_MIN, color: chartColors.muted },
      axisLabel: { fontFamily: font, fontSize: FS_MIN, formatter: (v: number) => `${v}%` },
    },
    series: [
      {
        name: t('charts:series.survival'),
        type: 'line',
        data: points.map((p) => Math.round(p.fraction * 1000) / 10),
        lineStyle: { color: chartColors.blue, width: 2 },
        areaStyle: { color: chartColors.survivalArea },
        showSymbol: false,
      },
    ],
  }
}
