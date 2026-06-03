import { calc } from './calc'
import { getCountry } from './countries'
import type { AppState, ProductConfig, ProductKey } from './types'

export interface GoalSeekResult {
  /** Required total monthly contribution across all products to hit the target. */
  totalMonthly: number
  /** False when the target can't be met even at the search ceiling. */
  reachable: boolean
}

/** Largest multiple of the user's current contributions the search will consider. */
const SCALE_CEIL = 20
/** Absolute monthly-contribution ceiling used when current contributions are zero. */
const ABS_CEIL_MONTHLY = 1_000_000
const ITERATIONS = 24

/** Sum of the user's current monthly contributions across products. */
function currentTotalMonthly(state: AppState): number {
  const country = getCountry(state.countryId)
  let total = 0
  for (const p of country.products) total += state.products[p.key]?.monthly ?? 0
  return total
}

/** Total monthly retirement income (private after-tax + state pension) the plan produces. */
function incomeFor(state: AppState): number {
  return calc.retirementIncomeForRatio(state, calc.summary(state))
}

/** Clone `state.products` with every monthly contribution multiplied by `scale`. */
function scaledProducts(state: AppState, scale: number): Record<ProductKey, ProductConfig> {
  const out: Record<ProductKey, ProductConfig> = {}
  for (const k of Object.keys(state.products)) {
    const row = state.products[k]
    out[k] = { ...row, monthly: row.monthly * scale }
  }
  return out
}

/** Distribute an absolute monthly total across products by their default allocation share. */
function absoluteProducts(
  state: AppState,
  totalMonthly: number,
): Record<ProductKey, ProductConfig> {
  const country = getCountry(state.countryId)
  let shareSum = 0
  for (const p of country.products) shareSum += p.defaultAllocationShare
  const out: Record<ProductKey, ProductConfig> = {}
  for (const p of country.products) {
    const row = state.products[p.key]
    const share = shareSum > 0 ? p.defaultAllocationShare / shareSum : 1 / country.products.length
    out[p.key] = { ...row, monthly: totalMonthly * share }
  }
  return out
}

/**
 * Reverse-solves the required total monthly contribution to reach a target total
 * monthly retirement income (private after-tax + state pension), in the units of the
 * active real/nominal mode. Retirement income is monotonic non-decreasing in
 * contributions, so a bisection on the contribution scale is exact up to its precision —
 * the same shape as `maxSustainableWithdrawalRate` in monteCarlo.ts.
 *
 * When the user has no contributions yet, scaling can't move the needle, so the search
 * runs on an absolute monthly amount distributed across products by default allocation share.
 */
export function requiredMonthlyContribution(
  state: AppState,
  targetMonthlyIncome: number,
): GoalSeekResult {
  const baseTotal = currentTotalMonthly(state)
  const usingAbsolute = baseTotal <= 0

  const incomeAt = (x: number): number =>
    incomeFor({
      ...state,
      products: usingAbsolute ? absoluteProducts(state, x) : scaledProducts(state, x),
    })
  const totalFor = (x: number): number => (usingAbsolute ? x : x * baseTotal)

  const ceil = usingAbsolute ? ABS_CEIL_MONTHLY : SCALE_CEIL

  // Already there (or target ≤ what state pension alone delivers): no extra contribution implied.
  if (incomeAt(0) >= targetMonthlyIncome) return { totalMonthly: 0, reachable: true }
  // Unreachable within the search ceiling — the plan can't get there on contributions alone.
  if (incomeAt(ceil) < targetMonthlyIncome)
    return { totalMonthly: totalFor(ceil), reachable: false }

  let lo = 0
  let hi = ceil
  for (let i = 0; i < ITERATIONS; i++) {
    const mid = (lo + hi) / 2
    if (incomeAt(mid) >= targetMonthlyIncome) hi = mid
    else lo = mid
  }
  // `hi` is the smallest tested level known to meet the target.
  return { totalMonthly: totalFor(hi), reachable: true }
}
