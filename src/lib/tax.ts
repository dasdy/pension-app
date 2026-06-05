/**
 * Shared progressive-tax primitives. Used both by country payroll functions
 * (monthly-ceiling brackets) and by the drawdown engine's bracket-aware
 * withdrawal tax (annual-ceiling brackets). The helpers are unit-agnostic:
 * `taxable` and each `ceiling` just have to be in the same units.
 */
export interface TaxBracket {
  /** Upper bound of this band, in the same units as `taxable`. Use `Infinity` for the top band. */
  ceiling: number
  /** Marginal rate (decimal) applied to income within this band. */
  rate: number
}

/** Total progressive tax owed on `taxable` under the given marginal `brackets`. */
export function bracketTax(taxable: number, brackets: readonly TaxBracket[]): number {
  let tax = 0
  let prevCeil = 0
  for (const { ceiling, rate } of brackets) {
    if (taxable <= prevCeil) break
    const band = Math.min(taxable, ceiling) - prevCeil
    tax += band * rate
    prevCeil = ceiling
  }
  return tax
}

/** Marginal rate that applies to the next unit of income at `taxable`. */
export function bracketRate(taxable: number, brackets: readonly TaxBracket[]): number {
  for (const { ceiling, rate } of brackets) {
    if (taxable <= ceiling) return rate
  }
  return brackets[brackets.length - 1]?.rate ?? 0
}

/**
 * Adapt a salary-only marginal-rate function to the `marginalTaxRate(grossMonthly, state)`
 * signature `CountryProfile` requires. Most countries' marginal rate is a pure function of
 * gross salary and ignores `state` (only UA's depends on it), so they share this wrapper
 * instead of each defining an identical `void state; return rateFn(gross)` shim.
 */
export function withoutState<S>(
  rate: (grossMonthly: number) => number,
): (grossMonthly: number, state: S) => number {
  return (grossMonthly) => rate(grossMonthly)
}
