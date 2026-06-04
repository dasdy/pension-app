import type { CountryProfile } from './countries/types'
import type { AppState } from './types'

/** Fallback when a country profile omits `inflationVolatility`. */
export const DEFAULT_INFLATION_VOLATILITY = { sigma: 0.015, persistence: 0.5 }

/**
 * Hard lower bound on a single year's inflation rate (−2%). Caps mild deflation in both the
 * conservative deterministic rate and each Monte Carlo AR(1) draw. Note this truncates the left
 * tail of the AR(1) distribution, so realised mean inflation is biased very slightly upward and
 * realised σ slightly downward — i.e. mildly conservative on real balances. Deep deflationary
 * spirals (e.g. −5%) are intentionally excluded as out-of-scope for a long-horizon planning tool.
 */
export const INFLATION_FLOOR = -0.02

/** Additive bump on annual inflation for deterministic projections when volatility is on. */
export const CONSERVATIVE_SIGMA_MULT = 0.5

export interface InflationParams {
  mean: number
  sigma: number
  rho: number
  shockSd: number
  volatilityEnabled: boolean
}

export interface ResolveInflationOptions {
  inflationSigma?: number
  inflationPersistence?: number
}

/** Country AR(1) inflation σ/ρ, with {@link DEFAULT_INFLATION_VOLATILITY} when omitted. */
export function countryInflationVolatility(country: CountryProfile): {
  sigma: number
  persistence: number
} {
  return country.inflationVolatility ?? DEFAULT_INFLATION_VOLATILITY
}

/**
 * Resolve inflation mean and AR(1) parameters for projections.
 * When `modelInflationVolatility` is off, `sigma` is 0 unless explicitly overridden (tornado).
 */
export function resolveInflationParams(
  state: AppState,
  country: CountryProfile,
  opts: ResolveInflationOptions = {},
): InflationParams {
  const defaults = countryInflationVolatility(country)
  const volatilityEnabled =
    opts.inflationSigma !== undefined ? opts.inflationSigma > 0 : state.modelInflationVolatility
  const sigma = Math.max(0, opts.inflationSigma ?? (volatilityEnabled ? defaults.sigma : 0))
  const rho = Math.min(0.95, Math.max(0, opts.inflationPersistence ?? defaults.persistence))
  const shockSd = sigma * Math.sqrt(Math.max(0, 1 - rho * rho))
  return {
    mean: state.inflation,
    sigma,
    rho,
    shockSd,
    volatilityEnabled,
  }
}

/**
 * Annual inflation rate used in deterministic compounding.
 * When volatility is on: conservative `μ + 0.5σ`; otherwise the slider mean.
 */
export function projectionInflationRate(state: AppState, country: CountryProfile): number {
  const { mean, sigma, volatilityEnabled } = resolveInflationParams(state, country)
  if (!volatilityEnabled || sigma <= 0) return mean
  return Math.max(INFLATION_FLOOR, mean + CONSERVATIVE_SIGMA_MULT * sigma)
}

/** Cumulative inflation factor `(1 + rate)^years` (year 0 → factor 1). */
export function cumulativeInflationFactor(
  state: AppState,
  country: CountryProfile,
  years: number,
): number {
  if (years <= 0) return 1
  const rate = projectionInflationRate(state, country)
  return Math.pow(1 + rate, years)
}

/** One AR(1) draw; `gauss` should return N(0,1). */
export function nextAr1InflationRate(
  prev: number,
  mean: number,
  rho: number,
  shockSd: number,
  gauss: () => number,
): number {
  let infl = mean + rho * (prev - mean) + shockSd * gauss()
  if (infl < INFLATION_FLOOR) infl = INFLATION_FLOOR
  return infl
}
