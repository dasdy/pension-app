import { getCountry } from './countries'
import type { ProductDef } from './countries/types'
import type { AppState, ProductConfig, ProductKey } from './types'

export type ReturnModel = 'simple' | 'fxBlended'

/** Nominal local-currency return from foreign asset return and UAH/USD drift. */
export function blendNominalReturn(assetReturn: number, fxDrift: number): number {
  return (1 + assetReturn) * (1 + fxDrift) - 1
}

export function isFxBlended(row: ProductConfig, def: ProductDef): boolean {
  return row.returnModel === 'fxBlended' && def.returnModel === 'fxBlended'
}

export function fxDriftForRow(row: ProductConfig, inflation: number): number {
  return row.fxDriftLinked ? inflation : row.fxDrift
}

/** Gross annual return (before fees) — FX-blended or simple. */
export function grossReturnRate(row: ProductConfig, def: ProductDef, inflation: number): number {
  if (!isFxBlended(row, def)) return row.returnRate
  const asset = row.assetReturn ?? def.defaultAssetReturn ?? row.returnRate
  const fx = fxDriftForRow(row, inflation)
  return blendNominalReturn(asset, fx)
}

/**
 * Annual return used in projections for this product row, net of fees.
 * Fees are subtracted linearly from the gross return (the "Bogle framing":
 * 1.5% TER eats 1.5 percentage points of long-run compound).
 */
export function effectiveReturnRate(
  row: ProductConfig,
  def: ProductDef,
  inflation: number,
): number {
  return grossReturnRate(row, def, inflation) - (row.feesAnnual ?? 0)
}

/**
 * Retirement-phase return net of a balance-weighted fee drag. Uses the per-product
 * `feesAnnual`, weighted by the supplied balances (typically the at-retirement
 * snapshot). Drawdown is approximated as a single scalar elsewhere, so this is
 * computed once at the retirement transition rather than re-weighted yearly.
 */
export function effectiveRetirementReturn(
  state: AppState,
  balances: Record<ProductKey, number>,
): number {
  const country = getCountry(state.countryId)
  let total = 0
  let weightedFee = 0
  for (const p of country.products) {
    const b = balances[p.key] ?? 0
    if (b <= 0) continue
    total += b
    weightedFee += b * (state.products[p.key]?.feesAnnual ?? 0)
  }
  const avgFee = total > 0 ? weightedFee / total : 0
  return state.retirementReturn - avgFee
}
