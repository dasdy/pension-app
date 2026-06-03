import { calc } from './calc'
import type { AppState, WithdrawalStrategy } from './types'

export interface StrategyComparisonRow {
  strategy: WithdrawalStrategy
  /** First-year after-tax monthly income from the portfolio (nominal / real). */
  afterTaxNom: number
  afterTaxReal: number
  /** Lifetime withdrawal tax paid across retirement (nominal / real). */
  lifetimeWithdrawalTaxNom: number
  lifetimeWithdrawalTaxReal: number
  /** Age the portfolio is exhausted, or null if it lasts to lifeExp. */
  depletionAge: number | null
}

/** Order shown in the comparison table — pro-rata baseline first. */
export const WITHDRAWAL_STRATEGIES: WithdrawalStrategy[] = [
  'proRata',
  'taxableFirst',
  'taxEfficient',
]

/**
 * Re-runs the deterministic `summary()` once per withdrawal *sequencing*
 * strategy (which product is drained first), holding everything else at the
 * user's settings. Lets the UI answer "does the draining order change my tax
 * bill / when I run out?" — the sequencing feature is otherwise invisible
 * because the headline only shows the active strategy.
 */
export function compareWithdrawalStrategies(state: AppState): StrategyComparisonRow[] {
  return WITHDRAWAL_STRATEGIES.map((strategy) => {
    const s = calc.summary({ ...state, withdrawalStrategy: strategy })
    return {
      strategy,
      afterTaxNom: s.afterTaxNom,
      afterTaxReal: s.afterTaxReal,
      lifetimeWithdrawalTaxNom: s.lifetimeWithdrawalTaxNom,
      lifetimeWithdrawalTaxReal: s.lifetimeWithdrawalTaxReal,
      depletionAge: s.depletionAge,
    }
  })
}
