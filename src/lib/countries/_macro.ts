/**
 * Shared macro defaults for country profiles (data vintage: May 2026).
 * Living-standard bands are single-person monthly amounts in today's local currency.
 */

/** Default share of net salary invested across all products on first load / reset. */
export const DEFAULT_INVESTMENT_RATE = 0.1

/** Round a monthly contribution for UI sliders — finer steps when the amount is small. */
export function roundMonthlyContrib(amount: number): number {
  if (amount < 50) return Math.round(amount)
  if (amount < 500) return Math.round(amount / 10) * 10
  return Math.round(amount / 100) * 100
}

/** Step for the necessary-expenses range slider, scaled to typical monthly amounts. */
export function necessaryExpensesSliderStep(modestMonthly: number): number {
  if (modestMonthly >= 10_000) return 500
  if (modestMonthly >= 3_000) return 100
  return 50
}
