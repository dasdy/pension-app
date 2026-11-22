import type { EChartsOption } from 'echarts'
import { productShortName } from '../../../i18n/countryText'
import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
import type { ChartT } from './_shared'
import type { AppState, PickedSummary } from '../../../lib/types'

/** Projected retirement balance by product — values follow real/nominal from `picked` */
export function retirementFvPieOption(
  state: AppState,
  picked: PickedSummary,
  t: ChartT,
): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const data = country.products
    .filter((p) => (picked.fvByProduct[p.key] ?? 0) > 0)
    .map((p) => ({
      name: productShortName(t, p),
      value: picked.fvByProduct[p.key],
      itemStyle: { color: p.accent },
    }))
  return {
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { name?: string; value?: number; percent?: number }
        const name = p.name ?? ''
        const value = typeof p.value === 'number' ? p.value : 0
        const pct = typeof p.percent === 'number' ? p.percent : 0
        return `${name}: ${fmt.moneyShort(value, currency)} (${fmt.pct(pct / 100, 0, currency.locale)})`
      },
    },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        label: {
          formatter: (params: unknown) => {
            const p = params as { name?: string; value?: number | string | (string | number)[] }
            const name = p.name ?? ''
            const raw = Array.isArray(p.value) ? p.value[0] : p.value
            const value = typeof raw === 'number' ? raw : 0
            return `${name}\n${fmt.moneyShort(value, currency)}`
          },
        },
        data,
      },
    ],
  }
}
