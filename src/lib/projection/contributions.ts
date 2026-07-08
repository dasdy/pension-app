import { effectiveMonthlyInPot, externalBonusMonthly } from '../contributionBenefits'
import { getCountry } from '../countries'
import { roundMonthlyContrib } from '../countries/_macro'
import type { CountryProfile, ProductDef } from '../countries/types'
import { cumulativeInflationFactor } from '../inflation'
import type { AppState, ProductConfig, ProductKey } from '../types'

/** Build the default `products` map from a country profile's `ProductDef[]`. */
export function productsFromCountry(country: CountryProfile): Record<ProductKey, ProductConfig> {
  const out: Record<ProductKey, ProductConfig> = {}
  for (const p of country.products) {
    const fx = p.returnModel === 'fxBlended'
    out[p.key] = {
      monthly: p.defaultMonthly,
      initialBalance: 0,
      returnRate: p.defaultReturnRate,
      returnModel: p.returnModel ?? 'simple',
      assetReturn: p.defaultAssetReturn ?? p.defaultReturnRate,
      fxDriftLinked: fx,
      fxDrift: country.inflationAnnual,
      taxRate: p.defaultTaxRate,
      feesAnnual: p.defaultFees ?? 0,
      note: p.note,
    }
  }
  return out
}

export function applyInvestmentRate(state: AppState, fractionOfNet: number): void {
  const country = getCountry(state.countryId)
  const net = country.netSalary(state.salary)
  const target = Math.max(0, net * fractionOfNet)
  const current = Object.values(state.products).reduce((a, p) => a + p.monthly, 0)
  if (current < 1) {
    for (const p of country.products) {
      state.products[p.key].monthly = roundMonthlyContrib(target * p.defaultAllocationShare)
    }
  } else {
    const scale = target / current
    for (const p of country.products) {
      const row = state.products[p.key]
      if (row) row.monthly = roundMonthlyContrib(row.monthly * scale)
    }
  }
}

/**
 * Net monthly pay from gross. When `state.contractorMode` is set and the
 * active country defines a matching IC sub-mode, the salary is treated as
 * monthly revenue and the IC formula is used; otherwise the country's
 * employee payroll function applies.
 */
export function netSalary(state: AppState, gross: number): number {
  const country = getCountry(state.countryId)
  if (state.contractorMode && country.contractor) {
    const mode = country.contractor.modes.find((m) => m.key === state.contractorMode)
    if (mode) return mode.netSalary(gross)
  }
  return country.netSalary(gross)
}

export function totalMonthlyContrib(state: AppState): number {
  return Object.values(state.products).reduce((a, p) => a + p.monthly, 0)
}

/** Year offset `y` from current age (same index as `simulate` loop). */
export function contribScaleFactor(state: AppState, yearOffset: number): number {
  if (!state.scaleContributionsWithInflation) return 1
  const country = getCountry(state.countryId)
  return cumulativeInflationFactor(state, country, yearOffset)
}

export function salaryNominalAtAge(state: AppState, age: number): number {
  const y = Math.max(0, age - state.currentAge)
  const country = getCountry(state.countryId)
  const f = state.scaleSalaryWithInflation ? cumulativeInflationFactor(state, country, y) : 1
  return state.salary * f
}

/** Monthly bonus (state subsidy / employer match) for one product, excluding tax reinvest. */
export function productBonus(productDef: ProductDef, state: AppState, yearOffset = 0): number {
  return externalBonusMonthly(state, productDef.key, yearOffset)
}

/** Total monthly inflow to the pot (own + subsidies + match + tax reinvest). */
export function effectiveMonthly(
  productDef: ProductDef,
  monthly: number,
  state: AppState,
  yearOffset = 0,
): number {
  return effectiveMonthlyInPot(state, productDef.key, monthly, yearOffset)
}

/**
 * Same as `annualInvestedForYear` but the caller supplies the contribution
 * scaling factor directly — used by Monte Carlo to feed in a path-specific
 * cumulative inflation factor instead of the deterministic
 * `(1 + inflation)^yearOffset`. If `scaleContributionsWithInflation` is off,
 * the supplied factor is ignored (always 1).
 */
export function annualInvestedWithScale(state: AppState, scale: number, yearOffset = 0): number {
  const f = state.scaleContributionsWithInflation ? scale : 1
  let t = 0
  for (const p of getCountry(state.countryId).products) {
    const mScaled = state.products[p.key].monthly * f
    t += effectiveMonthly(p, mScaled, state, yearOffset) * 12
  }
  return t
}

/** Total own + state bonus invested in one full year at `yearOffset` from current age. */
export function annualInvestedForYear(state: AppState, yearOffset: number): number {
  const f = contribScaleFactor(state, yearOffset)
  return annualInvestedWithScale(state, f, yearOffset)
}

/**
 * Per-product version of `annualInvestedWithScale`. Returns the yearly
 * contribution (own + bonus) broken out by product key — sum across keys
 * equals `annualInvestedWithScale(state, scale)` exactly. Used by Monte
 * Carlo to evolve each product's balance with its own factor-driven return.
 */
export function annualInvestedPerProductWithScale(
  state: AppState,
  scale: number,
  yearOffset = 0,
): Record<ProductKey, number> {
  const f = state.scaleContributionsWithInflation ? scale : 1
  const out: Record<ProductKey, number> = {}
  for (const p of getCountry(state.countryId).products) {
    const mScaled = state.products[p.key].monthly * f
    out[p.key] = effectiveMonthly(p, mScaled, state, yearOffset) * 12
  }
  return out
}
