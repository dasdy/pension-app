import type { EChartsOption } from 'echarts'
import type { TFunction } from 'i18next'
import { productShortName } from '../../../i18n/countryText'
import { getCountry } from '../../../lib/countries'
import type { AppState } from '../../../lib/types'

export function contributionsPieOption(state: AppState, t: TFunction): EChartsOption {
  const country = getCountry(state.countryId)
  const symbol = country.currency.symbol
  const data = country.products
    .filter((p) => (state.products[p.key]?.monthly ?? 0) > 0)
    .map((p) => ({
      name: productShortName(t, p),
      value: state.products[p.key].monthly,
      itemStyle: { color: p.accent },
    }))
  return {
    tooltip: { trigger: 'item', formatter: `{b}: {c} ${symbol}/mo ({d}%)` },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        label: { formatter: `{b}\n{c} ${symbol}` },
        data,
      },
    ],
  }
}
