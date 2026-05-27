import type { WithdrawalMode, WithdrawalStrategy } from './types'

export const WITHDRAWAL_STRATEGY_LABELS: Record<WithdrawalStrategy, string> = {
  proRata: 'Pro-rata (every product gives the same share)',
  taxableFirst: 'Taxable → tax-deferred → tax-free (standard advisor heuristic)',
  taxEfficient: 'Lowest-tax bucket first (note: usually maximises lifetime tax)',
}

export const WITHDRAWAL_MODE_LABELS: Record<WithdrawalMode, string> = {
  amortized: 'Amortise to life expectancy (deplete the pot by then)',
  fixedRate: 'Fixed rate — draw a % of the pot (the “4% rule”)',
}
