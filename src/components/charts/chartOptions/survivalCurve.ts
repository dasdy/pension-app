import type { EChartsOption } from 'echarts'
import { survivalByAge } from '../../../lib/survival'
import type { AppState } from '../../../lib/types'
import { font, xAxisAge } from './_shared'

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
        return `<div style="margin-bottom:4px">Age ${p.age}</div><b>${pct}%</b> of ${N} paths still have money`
      },
    },
    xAxis: { type: 'category', data: ages, ...xAxisAge },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      name: '% with money left',
      nameLocation: 'middle',
      nameGap: 38,
      nameTextStyle: { fontFamily: font, fontSize: 11, color: '#8a7f6a' },
      axisLabel: { fontFamily: font, fontSize: 10, formatter: (v: number) => `${v}%` },
    },
    series: [
      {
        name: 'Survival',
        type: 'line',
        data: points.map((p) => Math.round(p.fraction * 1000) / 10),
        lineStyle: { color: '#4a6b8a', width: 2 },
        areaStyle: { color: 'rgba(74,107,138,0.14)' },
        showSymbol: false,
      },
    ],
  }
}
