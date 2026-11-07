import type { WithdrawalMode, WithdrawalStrategy } from './types'

/** Catalog keys of the radio labels for each withdrawal sequencing strategy. */
export const WITHDRAWAL_STRATEGY_LABELS: Record<WithdrawalStrategy, string> = {
  proRata: 'inputs:withdrawal.strategy.proRata',
  taxableFirst: 'inputs:withdrawal.strategy.taxableFirst',
  taxEfficient: 'inputs:withdrawal.strategy.taxEfficient',
}

/** Catalog keys of the radio labels for each withdrawal sizing mode. */
export const WITHDRAWAL_MODE_LABELS: Record<WithdrawalMode, string> = {
  amortized: 'inputs:withdrawal.mode.amortized',
  fixedRate: 'inputs:withdrawal.mode.fixedRate',
}
