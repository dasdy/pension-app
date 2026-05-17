import { getCountry } from '../../../lib/countries'
import type { AppState, ProductKey, Summary } from '../../../lib/types'

export function findBestProductKey(state: AppState, summary: Summary): ProductKey | null {
  let bestKey: ProductKey | null = null
  let bestRatio = 0
  for (const p of getCountry(state.countryId).products) {
    const m = state.products[p.key]?.monthly ?? 0
    if (m > 0) {
      const fv = summary.fvByProduct[p.key]
      const invested = m * 12 * summary.yearsToRetire
      const ratio = invested > 0 ? fv / invested : 0
      if (ratio > bestRatio) {
        bestRatio = ratio
        bestKey = p.key
      }
    }
  }
  return bestKey
}
