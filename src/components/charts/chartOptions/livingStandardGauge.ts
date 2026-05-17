import type { EChartsOption } from 'echarts'
import { getCountry } from '../../../lib/countries'
import { cumulativeInflationFactor } from '../../../lib/inflation'
import { fmt } from '../../../lib/format'
import type { AppState } from '../../../lib/types'
import { font } from './_shared'

/**
 * Monthly net income vs the active country's rough single-person living-standard bands
 * (today's money). In nominal mode, thresholds are escalated by `inflation` to retirement.
 */
export function livingStandardGaugeOption(
  monthlyIncome: number,
  state: AppState,
  yearsToRetire: number,
): EChartsOption {
  const country = getCountry(state.countryId)
  const bands = country.livingStandardsMonthly
  const currency = country.currency
  const inflF = state.realMode ? 1 : cumulativeInflationFactor(state, country, yearsToRetire)
  const modestKc = inflF * bands.modest
  const middleKc = inflF * bands.middle
  const comfortableKc = inflF * bands.comfortable
  const ceilingKc = inflF * bands.ceiling

  const inc = Number.isFinite(monthlyIncome) ? Math.max(0, monthlyIncome) : 0
  const max = Math.max(ceilingKc, inc * 1.12, comfortableKc * 1.05)

  return {
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max,
        splitNumber: 5,
        axisLine: {
          lineStyle: {
            width: 14,
            color: [
              [modestKc / max, '#c14e26'],
              [middleKc / max, '#d9a441'],
              [comfortableKc / max, '#6b8e4e'],
              [1, '#4a6b8a'],
            ],
          },
        },
        pointer: { show: true, length: '55%', width: 6 },
        axisLabel: {
          fontFamily: font,
          fontSize: 9,
          distance: -46,
          formatter: (v: number) => {
            const n = Number(v)
            if (!Number.isFinite(n)) return ''
            if (n >= 1_000_000) return `${Math.round(n / 1e6)} M`
            if (n >= 1000) return `${Math.round(n / 1000)}k`
            return String(Math.round(n))
          },
        },
        detail: {
          fontSize: 22,
          fontFamily: font,
          offsetCenter: [0, '20%'],
          formatter: (val) => fmt.moneyShort(typeof val === 'number' ? val : Number(val), currency),
        },
        data: [{ value: Math.round(inc) }],
      },
    ],
  }
}
