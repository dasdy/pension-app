import { annualOutOfPocketPerProduct } from './contributionBenefits'
import { getCountry } from './countries'
import type { AppState, ProductKey, Summary } from './types'

/**
 * The product with the highest projected future value per dollar of out-of-pocket
 * contribution (`fvByProduct / (year-0 out-of-pocket × yearsToRetire)`). This is a
 * specific efficiency metric — "best bang per contributed buck" — not an overall
 * recommendation: it ignores risk, liquidity, and the user's own allocation.
 */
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
