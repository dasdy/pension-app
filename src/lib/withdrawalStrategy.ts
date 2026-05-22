import type { WithdrawalStrategy } from './types'

export const WITHDRAWAL_STRATEGY_LABELS: Record<WithdrawalStrategy, string> = {
  proRata: 'Pro-rata (every product gives the same share)',
  taxableFirst: 'Taxable → tax-deferred → tax-free (standard advisor heuristic)',
  taxEfficient: 'Lowest-tax bucket first (note: usually maximises lifetime tax)',
}
