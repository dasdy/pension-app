import { getCountry } from './countries'
import type { ProductDef } from './countries/types'
import { productSigmaFromMix, resolveFactorMix } from './factorModel'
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
 *
 * This is the **arithmetic-mean** rate — the number the user enters and what
 * Monte Carlo treats as the per-product mean before adding factor noise. For
 * the **realised compounded** rate used by the deterministic projection, see
 * `geometricReturnRate`.
 */
export function effectiveReturnRate(
  row: ProductConfig,
  def: ProductDef,
  inflation: number,
): number {
  return grossReturnRate(row, def, inflation) - (row.feesAnnual ?? 0)
}

/**
 * Accumulation rate after the variance drag `σ²/2`.
 *
 * Users enter arithmetic-mean return expectations (e.g. "7% stocks"), but a
 * process with volatility σ realises a compounded return ≈ μ − σ²/2 over long
 * horizons (Itō / log-normal adjustment). Without this correction, the
 * deterministic projection systematically over-shoots the Monte Carlo median —
 * MC paths naturally land at the geometric mean because their `mean + noise`
 * draws produce a log-normal-ish distribution. For 7% stocks at 17% σ that's
 * `7% − 1.4% = 5.6%` realised, a meaningful gap over 30 years.
 *
 * σ comes from the product's `factorMix`, the same σ the Monte Carlo engine
 * uses, so the deterministic line tracks the MC median structurally rather
 * than by coincidence. Only the deterministic engine consumes this — MC keeps
 * the arithmetic mean and lets noise produce geometric realisations.
 */
export function geometricReturnRate(
  row: ProductConfig,
  def: ProductDef,
  inflation: number,
): number {
  const arith = effectiveReturnRate(row, def, inflation)
  const sigma = productSigmaFromMix(resolveFactorMix(def))
  return arith - 0.5 * sigma * sigma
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
