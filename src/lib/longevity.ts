import { AGE_BOUNDS } from './ageBounds'
import type { LongevityMode } from './types'

/**
 * Plan-to-longevity-percentile helper.
 *
 * A retirement plan that ends at *life expectancy* (a median figure) leaves ~half
 * of people outliving their money by construction. To let users plan to a
 * longevity percentile instead, we model the age-at-death distribution conditional
 * on the current age with the one-parameter Gompertz law used in retirement
 * research (Milevsky): the probability of surviving from `currentAge` to age `x` is
 *
 *     S(x) = exp[ A · (1 − e^((x − currentAge)/b)) ],
 *     A    = ln(0.5) / (1 − e^((medianAge − currentAge)/b)).
 *
 * `A` is pinned by the median constraint `S(medianAge) = 0.5`, so the *only* free
 * parameter is the dispersion `b` (years). This is a deliberately **generic** curve
 * — not country- or sex-specific (we don't fake actuarial tables) — but it gives an
 * honest, monotone mapping between "plan to the age only N% exceed" and a planning
 * age, anchored on whatever median life-expectancy the active country exposes.
 */

/** Gompertz dispersion (years). ~10 is the canonical adult value in the literature. */
export const LONGEVITY_DISPERSION_YEARS = 10

/**
 * Survival fraction *remaining at* the target age for each percentile mode — i.e.
 * the share of the cohort expected to live beyond the derived planning age.
 * `median` ⇒ 50% live longer, `p90` ⇒ only 10% live longer, etc.
 */
export const LONGEVITY_SURVIVAL_FRACTION: Record<Exclude<LongevityMode, 'custom'>, number> = {
  median: 0.5,
  p75: 0.25,
  p90: 0.1,
  p95: 0.05,
}

/** Catalog keys of the short chip labels for the longevity-mode selector. */
export const LONGEVITY_MODE_LABELS: Record<LongevityMode, string> = {
  custom: 'inputs:longevity.mode.custom',
  median: 'inputs:longevity.mode.median',
  p75: 'inputs:longevity.mode.p75',
  p90: 'inputs:longevity.mode.p90',
  p95: 'inputs:longevity.mode.p95',
}

/** Clamp to the `lifeExp` bounds (`AGE_BOUNDS`), and round to a whole year. */
function clampAge(age: number): number {
  const { min, max } = AGE_BOUNDS.lifeExp
  return Math.round(Math.min(max, Math.max(min, age)))
}

/** The Gompertz `A` constant pinned by `S(medianAge) = 0.5`, or null if inputs are degenerate. */
function gompertzA(currentAge: number, medianAge: number, b: number): number | null {
  if (!(b > 0) || medianAge <= currentAge) return null
  const denom = 1 - Math.exp((medianAge - currentAge) / b)
  if (denom === 0) return null
  return Math.log(0.5) / denom
}

/**
 * Age `x` such that only `survivalFraction` of the cohort is expected to survive
 * past it (e.g. `0.1` → the "90th-percentile longevity" age). Returns `medianAge`
 * exactly at `survivalFraction === 0.5`, and is monotonically older as the fraction
 * shrinks. Falls back to the clamped median for degenerate inputs.
 */
export function longevityAgeForPercentile(
  currentAge: number,
  medianAge: number,
  survivalFraction: number,
  b: number = LONGEVITY_DISPERSION_YEARS,
): number {
  const A = gompertzA(currentAge, medianAge, b)
  if (A === null || !(survivalFraction > 0) || !(survivalFraction < 1)) return clampAge(medianAge)
  // S(x) = survivalFraction ⇒ x = currentAge + b · ln(1 − ln(s)/A).
  // ln(s) < 0 and A > 0, so the inner term exceeds 1 ⇒ x > currentAge.
  const inner = 1 - Math.log(survivalFraction) / A
  return clampAge(currentAge + b * Math.log(inner))
}

/**
 * Inverse of {@link longevityAgeForPercentile}: the share of the cohort expected
 * to still be alive at `age` (in [0, 1]). Used to frame whatever horizon the user
 * has set ("about X% of N-year-olds live longer than age …").
 */
export function survivalFractionAtAge(
  currentAge: number,
  medianAge: number,
  age: number,
  b: number = LONGEVITY_DISPERSION_YEARS,
): number {
  if (age <= currentAge) return 1
  const A = gompertzA(currentAge, medianAge, b)
  if (A === null) return age >= medianAge ? 0 : 1
  const s = Math.exp(A * (1 - Math.exp((age - currentAge) / b)))
  return Math.min(1, Math.max(0, s))
}

/**
 * Planning age implied by a longevity mode, or `null` for `custom` (caller keeps
 * the user's manually-entered `lifeExp`). The single place mode → derived age lives,
 * so the store and any UI can't drift.
 */
export function lifeExpForMode(
  mode: LongevityMode,
  currentAge: number,
  medianAge: number,
  b: number = LONGEVITY_DISPERSION_YEARS,
): number | null {
  if (mode === 'custom') return null
  return longevityAgeForPercentile(currentAge, medianAge, LONGEVITY_SURVIVAL_FRACTION[mode], b)
}
