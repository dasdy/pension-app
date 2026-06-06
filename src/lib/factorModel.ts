import { getCountry } from './countries'
import type { CountryProfile, ProductDef } from './countries/types'
import type { AppState, ProductKey } from './types'

/**
 * 3-factor model for Monte Carlo. Products carry a `factorMix` (or fall back
 * to a default derived from their expected return). Each year MC draws three
 * correlated unit normals and combines them with each product's factor weights
 * to produce a product-specific noise. Product *means* stay anchored to the
 * user-set return sliders; only the variance structure is factor-driven, so
 * diversification across asset classes is visible without shifting the median.
 *
 * Defaults are long-run realized figures derived from Damodaran's NYU Stern
 * annual returns dataset (S&P 500, 10-year US Treasury, 3-month T-Bill, 1928–):
 *   https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html
 *
 *  - Equity σ ≈ 17%   (S&P 500 annual return σ)
 *  - Bonds  σ ≈  6%   (10-year US Treasury annual return σ; intermediate-duration proxy)
 *  - Cash   σ ≈  1%   (3-month T-Bill annual return σ)
 *  - Equity↔Bonds 0.15  (long-run blend; pre-2000 ≈0.10, 2000s−2010s flat-to-negative,
 *                        2022−24 strongly positive — 0.15 is a centred long-run figure)
 *  - Equity↔Cash 0.00   (essentially uncorrelated)
 *  - Bonds↔Cash 0.40    (both rate-sensitive; moves with central-bank policy)
 */

export interface FactorMix {
  equity: number
  bonds: number
  cash: number
}

export const FACTOR_SIGMAS: FactorMix = { equity: 0.17, bonds: 0.06, cash: 0.01 }

const FACTOR_CORR: readonly (readonly number[])[] = [
  [1.0, 0.15, 0.0],
  [0.15, 1.0, 0.4],
  [0.0, 0.4, 1.0],
]

export const FACTOR_CHOLESKY: readonly (readonly number[])[] = (() => {
  const n = 3
  const L: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = FACTOR_CORR[i][j]
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]
      if (i === j) L[i][j] = Math.sqrt(Math.max(0, s))
      else L[i][j] = s / L[j][j]
    }
  }
  return L
})()

export function applyCholesky(
  L: readonly (readonly number[])[],
  z: readonly [number, number, number],
): [number, number, number] {
  return [
    L[0][0] * z[0],
    L[1][0] * z[0] + L[1][1] * z[1],
    L[2][0] * z[0] + L[2][1] * z[1] + L[2][2] * z[2],
  ]
}

/**
 * Degrees of freedom for the Student-t factor innovations (lower = fatter tails).
 * df = 5 ≈ the empirical excess kurtosis of annual equity returns (kurtosis 6 vs the
 * Gaussian 3): real crashes happen far more often than a normal model implies. Must be
 * > 2 so the variance is finite.
 */
export const FACTOR_T_DOF = 5

/**
 * Common scale that turns a vector of correlated standard normals into a unit-variance
 * *multivariate* Student-t draw. Multiply each correlated-normal component by the returned
 * scalar:  T = Z · √((dof − 2) / G),  G = Σᵢ gᵢ²  (a χ²(dof) mixing variable).
 *
 * A single χ² shared across the three factors gives joint tail dependence — a tail year
 * inflates equity, bonds and cash together, the "everything sells off at once" behaviour a
 * Gaussian model misses — while leaving the correlation matrix and per-factor *variance*
 * unchanged (the √((dof−2)/dof) standardisation cancels the t's dof/(dof−2) variance
 * inflation). Consumes exactly `dof` gauss() draws, so the caller's per-year RNG cadence
 * stays constant and the simulation stays deterministic.
 */
export function studentTScale(gauss: () => number, dof: number = FACTOR_T_DOF): number {
  let g = 0
  for (let i = 0; i < dof; i++) {
    const n = gauss()
    g += n * n
  }
  // Guard the (vanishingly unlikely) all-zero chi-square so the scale stays finite.
  return Math.sqrt((dof - 2) / Math.max(g, 1e-12))
}

function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x
}

function normalize(mix: FactorMix): FactorMix {
  const s = mix.equity + mix.bonds + mix.cash
  if (s <= 0) return { equity: 0, bonds: 0, cash: 1 }
  return { equity: mix.equity / s, bonds: mix.bonds / s, cash: mix.cash / s }
}

/**
 * Heuristic default when a `ProductDef` does not declare `factorMix`.
 * Maps the product's `defaultReturnRate` to a plausible factor mix:
 *   - 2% → all cash
 *   - 8%+ → all equity
 *   - in between → equity ramps up linearly; remainder split 70/30 bonds/cash
 */
function defaultFactorMixFromRate(rate: number): FactorMix {
  const equity = clamp01((rate - 0.02) / 0.06)
  const rest = 1 - equity
  return { equity, bonds: rest * 0.7, cash: rest * 0.3 }
}

export function resolveFactorMix(def: ProductDef): FactorMix {
  if (def.factorMix) return normalize(def.factorMix)
  return defaultFactorMixFromRate(def.defaultReturnRate)
}

export function productSigmaFromMix(mix: FactorMix): number {
  const w = [mix.equity, mix.bonds, mix.cash]
  const sigmas = [FACTOR_SIGMAS.equity, FACTOR_SIGMAS.bonds, FACTOR_SIGMAS.cash]
  let v = 0
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      v += w[i] * w[j] * sigmas[i] * sigmas[j] * FACTOR_CORR[i][j]
    }
  }
  return Math.sqrt(Math.max(0, v))
}

/**
 * Weighted aggregation of per-product factor mixes into a portfolio mix.
 * `weightFn(productKey)` returns the (non-normalised) weight for that product;
 * the returned mix sums to 1.
 */
function portfolioFactorMix(
  _state: AppState,
  country: CountryProfile,
  weightFn: (key: ProductKey) => number,
): FactorMix {
  let totalW = 0
  let eq = 0
  let bd = 0
  let ca = 0
  for (const p of country.products) {
    const w = Math.max(0, weightFn(p.key))
    if (w <= 0) continue
    const m = resolveFactorMix(p)
    eq += w * m.equity
    bd += w * m.bonds
    ca += w * m.cash
    totalW += w
  }
  if (totalW <= 0) return { equity: 0, bonds: 0, cash: 1 }
  return { equity: eq / totalW, bonds: bd / totalW, cash: ca / totalW }
}

/**
 * Contribution-weighted portfolio factor mix using year-0 monthly contributions.
 * Used by Monte Carlo to derive a portfolio σ for the `sd` readout and to
 * influence the deterministic seed mixer.
 */
export function contributionWeightedMix(state: AppState): FactorMix {
  const country = getCountry(state.countryId)
  return portfolioFactorMix(state, country, (k) => state.products[k]?.monthly ?? 0)
}
