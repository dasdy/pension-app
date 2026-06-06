import type { AppState, Summary } from './types'
import { calc } from './calc'
import { getCountry } from './countries'
import { cumulativeInflationFactor } from './inflation'

export interface NeedsVsIncome {
  /**
   * The user's own modelled monthly spend target, in the active money mode:
   * today's money in real mode, escalated to the retirement year in nominal mode
   * (so it is comparable to {@link NeedsVsIncome.income}).
   */
  need: number
  /** Projected monthly retirement income in the active money mode. */
  income: number
  /** `income − need`: positive is a surplus, negative a shortfall (active money mode). */
  surplus: number
  /** `income / need`, or 0 when there is no need to cover. */
  coverageRatio: number
  /** Whether projected income covers the modelled need. */
  coversNeed: boolean
  /**
   * Which spend basis `need` came from (mirrors `calc.spendTargetMonthly` / `fiTargetMode`):
   * `lean` = necessary expenses only; `lifestyle` = current take-home.
   */
  basis: AppState['fiTargetMode']
}

/**
 * The user's *own* modelled retirement need vs their projected retirement income.
 * The living-standard gauge only compares income against generic country reference
 * bands; this fills the gap by using the spend target the rest of the app already
 * derives (`calc.spendTargetMonthly`, driven by `fiTargetMode`), so the FI target,
 * goal-seek and this card can't disagree about what "need" means.
 *
 * `spendTargetMonthly` is a today's-money figure, so in nominal mode we escalate it
 * by cumulative inflation to the retirement date — the same convention the
 * living-standard gauge uses for its bands, keeping the two adequacy visuals aligned.
 * Pure / React-free.
 */
export function needsVsIncome(state: AppState, summary: Summary): NeedsVsIncome {
  const country = getCountry(state.countryId)
  const inflF = state.realMode
    ? 1
    : cumulativeInflationFactor(state, country, summary.yearsToRetire)
  const need = calc.spendTargetMonthly(state) * inflF
  const income = calc.retirementIncomeForRatio(state, summary)
  const surplus = income - need
  const coverageRatio = need > 0 ? income / need : 0
  return {
    need,
    income,
    surplus,
    coverageRatio,
    coversNeed: income >= need,
    basis: state.fiTargetMode,
  }
}
