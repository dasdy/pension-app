import { calc } from './calc'
import type { AppState, WithdrawalMode } from './types'

export interface WithdrawalModeRow {
  mode: WithdrawalMode
  /** First-year after-tax monthly income from the portfolio (nominal / real). */
  afterTaxNom: number
  afterTaxReal: number
  /** Lifetime withdrawal tax paid across retirement (nominal / real). */
  lifetimeWithdrawalTaxNom: number
  lifetimeWithdrawalTaxReal: number
  /** Age the portfolio is exhausted, or null if it lasts to lifeExp. */
  depletionAge: number | null
}

/** Order shown in the comparison table — amortized (deplete-by-lifeExp) first. */
export const WITHDRAWAL_MODES: WithdrawalMode[] = ['amortized', 'fixedRate']

/**
 * Re-runs the deterministic `summary()` once per withdrawal *sizing* mode
 * (amortized PMT vs the fixed-rate "4% rule"), holding everything else at the
 * user's settings. The headline only ever shows the active mode, so this is the
 * UI's only place to contrast "spend the pot exactly by lifeExp" against "take a
 * fixed % each year": amortized lands on zero at lifeExp by construction, while a
 * fixed rate either leaves a balance or runs dry early. The fixed-rate row uses
 * the user's own `withdrawalRate`.
 */
export function compareWithdrawalModes(state: AppState): WithdrawalModeRow[] {
  return WITHDRAWAL_MODES.map((mode) => {
    const s = calc.summary({ ...state, withdrawalMode: mode })
    return {
      mode,
      afterTaxNom: s.afterTaxNom,
      afterTaxReal: s.afterTaxReal,
      lifetimeWithdrawalTaxNom: s.lifetimeWithdrawalTaxNom,
      lifetimeWithdrawalTaxReal: s.lifetimeWithdrawalTaxReal,
      depletionAge: s.depletionAge,
    }
  })
}
