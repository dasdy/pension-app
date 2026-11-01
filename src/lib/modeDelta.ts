import { msg, type MsgDescriptor } from './msg'
import type { Summary } from './types'

export interface ModeDeltaRow {
  key: string
  /** Short label for the figure (e.g. "Portfolio at retirement"). */
  label: MsgDescriptor
  /** Today's-money (real) value — what the figure buys in today's prices. */
  real: number
  /** Future-money (nominal) value at the retirement date — the bigger sticker number. */
  nominal: number
}

export interface ModeDelta {
  /**
   * Cumulative inflation multiplier from today to the retirement date. Every
   * nominal headline equals its real counterpart times this single factor (the
   * Real toggle never re-runs the simulation — it just deflates by this), so it
   * is recovered from any nominal/real pair rather than recomputed.
   */
  inflationMult: number
  /** Percentage by which the future-money figures exceed today's-money figures. */
  inflationGapPct: number
  yearsToRetire: number
  rows: ModeDeltaRow[]
}

/**
 * The "mode delta": what flipping the Today's / Future money toggle actually
 * changes. Because real values are just the nominal series deflated by one
 * retirement-date inflation factor, *every* headline scales by the same
 * multiplier — so the honest message is "future-money figures look ~N% bigger
 * purely because of {yearsToRetire} years of inflation, not extra wealth."
 * Pure: reads only the paired fields already on `summary`.
 */
export function modeDelta(summary: Summary): ModeDelta {
  // portfolioReal = portfolioNom / inflMult ⇒ inflMult = portfolioNom / portfolioReal.
  // Fall back to the income pair when the pot is empty, then to 1 (no gap to show).
  const inflationMult =
    summary.portfolioReal > 0
      ? summary.portfolioNom / summary.portfolioReal
      : summary.totalMonthlyReal > 0
        ? summary.totalMonthlyNom / summary.totalMonthlyReal
        : 1
  const inflationGapPct = (inflationMult - 1) * 100

  const rows: ModeDeltaRow[] = [
    {
      key: 'portfolio',
      label: msg('common:figures.portfolioAtRetirement'),
      real: summary.portfolioReal,
      nominal: summary.portfolioNom,
    },
    {
      key: 'total',
      label: msg('charts:modeDelta.totalIncome'),
      real: summary.totalMonthlyReal,
      nominal: summary.totalMonthlyNom,
    },
    {
      key: 'afterTax',
      label: msg('charts:modeDelta.fromInvestments'),
      real: summary.afterTaxReal,
      nominal: summary.afterTaxNom,
    },
    {
      key: 'state',
      label: msg('charts:modeDelta.statePension'),
      real: summary.stateReal,
      nominal: summary.stateNom,
    },
  ]

  return { inflationMult, inflationGapPct, yearsToRetire: summary.yearsToRetire, rows }
}
