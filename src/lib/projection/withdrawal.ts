import { getCountry } from '../countries'
import { cumulativeInflationFactor } from '../inflation'
import type { AppState, ProductKey } from '../types'

export { withdrawalGroups } from '../drawdown'

/**
 * State pension in today's purchasing power (real-mode convention).
 * Treated as CPI-indexed: constant in real terms, escalates in nominal projections.
 */
export function statePensionMonthlyReal(state: AppState): number {
  return state.statePension
}

/** State pension as a nominal monthly amount at the start of retirement. */
export function statePensionMonthlyNominalAtRetire(state: AppState, yearsToRetire: number): number {
  const country = getCountry(state.countryId)
  return state.statePension * cumulativeInflationFactor(state, country, yearsToRetire)
}

/**
 * Convert a planned real-constant gross monthly draw into the realised
 * after-tax monthly figure, weighted by where each Kč actually came from over
 * the retirement horizon.
 *
 * `grossDrawsRealByProduct` is the per-product lifetime gross drawn, in
 * today's money (i.e. nominal draws deflated to the start of retirement).
 * When no draws have been recorded (e.g. portfolio empty at retirement, or a
 * caller wiring up the helper before running `simulate`), we return the gross
 * draw unchanged rather than guessing a tax mix — the prior balance-weighted
 * fallback was removed when the per-product draw ledger landed in `simulate`.
 */
export function afterTaxMonthlyFromPlannedReal(
  state: AppState,
  plannedMonthlyRealGross: number,
  grossDrawsRealByProduct: Record<ProductKey, number>,
): number {
  const country = getCountry(state.countryId)
  let totalDraw = 0
  for (const k of Object.keys(grossDrawsRealByProduct)) totalDraw += grossDrawsRealByProduct[k]
  if (totalDraw <= 0) return plannedMonthlyRealGross
  let weightedNetRate = 0
  for (const p of country.products) {
    const row = state.products[p.key]
    const share = grossDrawsRealByProduct[p.key] / totalDraw
    weightedNetRate += share * (1 - row.taxRate)
  }
  return plannedMonthlyRealGross * weightedNetRate
}

/**
 * Real-constant monthly draw (today's money) sustainable for `years` from
 * `portfolioNom`, given nominal return `r` and assumed inflation `i`.
 * Convert portfolio to real, solve PMT at the **effective monthly real rate**
 * `(1 + r/12)/(1 + i)^(1/12) − 1` — this matches the simulate-loop's monthly
 * compounding + monthly inflation escalation exactly, so the real balance
 * depletes at the end of the planning horizon. The returned value is the
 * planned real monthly spend in today's money; month-`m` nominal payment is
 * this value × `inflMultAtRetire` × `(1+i)^(m/12)`.
 */
export function plannedMonthlyReal(
  portfolioNom: number,
  inflMultAtRetire: number,
  annualNominal: number,
  annualInflation: number,
  years: number,
): number {
  if (years <= 0) return 0
  const portfolioReal = portfolioNom / Math.max(1e-9, inflMultAtRetire)
  const rNomMonthly = annualNominal / 12
  const inflMonthly = Math.pow(1 + annualInflation, 1 / 12) - 1
  const rRealMonthly = (1 + rNomMonthly) / (1 + inflMonthly) - 1
  const n = Math.round(years * 12)
  if (Math.abs(rRealMonthly) < 1e-12) return portfolioReal / n
  return (portfolioReal * rRealMonthly) / (1 - Math.pow(1 + rRealMonthly, -n))
}

/**
 * Planned real-constant monthly draw (today's money) under the state's
 * `withdrawalMode`. Both engines size the draw exactly once at retirement
 * through this helper; everything downstream (real escalation, sequencing,
 * depletion tracking) is identical regardless of mode.
 * - `fixedRate`: `withdrawalRate × portfolioReal / 12` — the "4% rule". The
 *    return/inflation/years args are ignored (the rate is the policy).
 * - `amortized`: delegates to `plannedMonthlyReal` (PMT that depletes at lifeExp).
 */
export function plannedMonthlyRealForMode(
  s: AppState,
  portfolioNom: number,
  inflMultAtRetire: number,
  annualNominal: number,
  annualInflation: number,
  years: number,
): number {
  if (s.withdrawalMode === 'fixedRate') {
    const portfolioReal = portfolioNom / Math.max(1e-9, inflMultAtRetire)
    return (s.withdrawalRate * portfolioReal) / 12
  }
  return plannedMonthlyReal(portfolioNom, inflMultAtRetire, annualNominal, annualInflation, years)
}
