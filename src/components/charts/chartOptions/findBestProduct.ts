import { annualOutOfPocketPerProduct } from '../../../lib/contributionBenefits'
import { getCountry } from '../../../lib/countries'
import type { AppState, ProductKey, Summary } from '../../../lib/types'

export function findBestProductKey(state: AppState, summary: Summary): ProductKey | null {
  let bestKey: ProductKey | null = null
  let bestRatio = 0
  const oopYear0 = annualOutOfPocketPerProduct(state, 0)
  for (const p of getCountry(state.countryId).products) {
    const oopAnnual = oopYear0[p.key] ?? 0
    if (oopAnnual > 0) {
      const fv = summary.fvByProduct[p.key]
      const invested = oopAnnual * summary.yearsToRetire
      const ratio = invested > 0 ? fv / invested : 0
      if (ratio > bestRatio) {
        bestRatio = ratio
        bestKey = p.key
      }
    }
  }
  return bestKey
}
