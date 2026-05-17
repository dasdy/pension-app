import { calc } from './calc'
import { getCountry } from './countries'
import type { CountryProfile } from './countries/types'
import type { AppState } from './types'

/** Fallback when a country profile omits `inflationVolatility`. Tuned for a low-vol developed economy. */
const DEFAULT_INFLATION_VOLATILITY = { sigma: 0.015, persistence: 0.5 }
const INFLATION_FLOOR = -0.02

function inflationVolatility(country: CountryProfile): { sigma: number; persistence: number } {
  return country.inflationVolatility ?? DEFAULT_INFLATION_VOLATILITY
}

export const CRISIS_PRESETS = {
  mild: { label: 'Mild recession', shocks: [-0.15], summary: 'one −15% year (1990-style)' },
  severe: { label: 'Severe crisis', shocks: [-0.37, 0.25], summary: '2008-style: −37% then +25% rebound' },
  dotcom: {
    label: 'Dot-com / 3-yr slump',
    shocks: [-0.12, -0.21, -0.22],
    summary: '2000–02: three losing years in a row',
  },
  stagflation: {
    label: 'Stagflation',
    shocks: [-0.08, -0.08, -0.08, -0.04],
    summary: '4 flat-to-negative years',
  },
  covid: {
    label: 'COVID flash crash',
    shocks: [-0.2, 0.18],
    summary: '2020: sharp drop, fast snap-back',
  },
} as const

export interface McBand {
  age: number
  p05: number
  p25: number
  p50: number
  p75: number
  p95: number
}

export interface MonteCarloResult {
  bands: McBand[]
  avgReturn: number
  sd: number
  /** AR(1) inflation noise used for this run (`sigma` = unconditional annual σ; ρ = persistence). */
  inflationSigma: number
  inflationPersistence: number
  /** Year-1 total contribution (for display); full path uses `scaleContributionsWithInflation` when set */
  annualContrib: number
  annualContribLastYear: number
  years: number
  crisisStartY: number
  preset: (typeof CRISIS_PRESETS)[keyof typeof CRISIS_PRESETS]
  N: number
}

/** Overrides for tornado-style what-ifs. Empty object = use country defaults. */
export interface RunMonteCarloOptions {
  inflationSigma?: number
  inflationPersistence?: number
}

/**
 * Volatility model: every country has roughly one "stocks-like" product (highest expected return)
 * which we use as a proxy for equity exposure. σ scales with that product's share of contributions.
 */
function equityShareProxy(state: AppState): number {
  const country = getCountry(state.countryId)
  const total = calc.totalMonthlyContrib(state)
  if (total <= 0) return 0.4
  let bestKey: string | null = null
  let bestRate = -Infinity
  for (const p of country.products) {
    if (p.defaultReturnRate > bestRate) {
      bestRate = p.defaultReturnRate
      bestKey = p.key
    }
  }
  if (!bestKey) return 0.4
  return state.products[bestKey].monthly / total
}

export function runMonteCarlo(state: AppState, opts: RunMonteCarloOptions = {}): MonteCarloResult {
  const country = getCountry(state.countryId)
  const years = Math.max(1, state.retireAge - state.currentAge)
  const totalContrib = calc.totalMonthlyContrib(state)
  let avgReturn = 0
  if (totalContrib > 0) {
    for (const p of country.products) {
      const w = state.products[p.key].monthly / totalContrib
      avgReturn += w * state.products[p.key].returnRate
    }
  } else {
    avgReturn = 0.05
  }
  const sd = 0.04 + equityShareProxy(state) * 0.13

  const inflDefaults = inflationVolatility(country)
  const inflSigma = Math.max(0, opts.inflationSigma ?? inflDefaults.sigma)
  const inflRho = Math.min(0.95, Math.max(0, opts.inflationPersistence ?? inflDefaults.persistence))
  // Scale per-step shock so the *unconditional* std-dev of an AR(1) series matches `inflSigma`.
  const inflShockSd = inflSigma * Math.sqrt(Math.max(0, 1 - inflRho * inflRho))
  const inflMean = state.inflation

  const annualContribYear0 = calc.annualInvestedForYear(state, 0)
  const annualContribLastYear =
    years > 0 ? calc.annualInvestedForYear(state, Math.max(0, years - 1)) : annualContribYear0

  const crisis = state.mcCrisis
  const preset = CRISIS_PRESETS[crisis.type] || CRISIS_PRESETS.severe
  const crisisStartY = Math.max(
    1,
    Math.min(years - preset.shocks.length, crisis.age - state.currentAge),
  )
  const crisisOverride: Record<number, number> = {}
  if (crisis.enabled) {
    preset.shocks.forEach((shock, i) => {
      crisisOverride[crisisStartY + i] = shock
    })
  }

  let seed =
    (years * 1009 +
      Math.round(avgReturn * 10000) +
      Math.round(annualContribYear0) +
      Math.round(inflSigma * 100000) * 13 +
      Math.round(inflRho * 1000) * 17 +
      (crisis.enabled ? crisis.age * 31 + preset.shocks.length * 7 + 991 : 0)) |
    0
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand())

  const N = 200
  const sims: number[][] = []
  // Per-path cumulative inflation factor at each year-end (index 0 = today = 1).
  // Used both to scale contributions (when `scaleContributionsWithInflation`) and
  // to deflate nominal balances to real terms in `realMode`.
  const deflators: number[][] = []
  for (let s = 0; s < N; s++) {
    let bal = 0
    let inflPrev = inflMean
    let cumInfl = 1
    const row = [0]
    const dRow = [1]
    for (let y = 1; y <= years; y++) {
      let infl = inflMean + inflRho * (inflPrev - inflMean) + inflShockSd * gauss()
      if (infl < INFLATION_FLOOR) infl = INFLATION_FLOOR
      cumInfl *= 1 + infl
      inflPrev = infl

      const r = crisisOverride[y] !== undefined ? crisisOverride[y] : avgReturn + sd * gauss()
      // Contributions for the year that *just ended* used last year's cumulative inflation —
      // matches the deterministic `annualInvestedForYear(state, y-1)` indexing.
      const add = calc.annualInvestedWithScale(state, dRow[y - 1])
      bal = bal * (1 + r) + add
      row.push(bal)
      dRow.push(cumInfl)
    }
    sims.push(row)
    deflators.push(dRow)
  }

  if (state.realMode) {
    // Deflate each path by its own cumulative inflation before taking percentiles —
    // otherwise the bands would only reflect return variance, not inflation variance.
    for (let s = 0; s < N; s++) {
      for (let y = 0; y <= years; y++) sims[s][y] /= deflators[s][y]
    }
  }

  const bands: McBand[] = []
  for (let y = 0; y <= years; y++) {
    const col = sims.map((s) => s[y]).sort((a, b) => a - b)
    const q = (p: number) => col[Math.min(col.length - 1, Math.floor(col.length * p))]
    bands.push({
      age: state.currentAge + y,
      p05: q(0.05),
      p25: q(0.25),
      p50: q(0.5),
      p75: q(0.75),
      p95: q(0.95),
    })
  }

  return {
    bands,
    avgReturn,
    sd,
    inflationSigma: inflSigma,
    inflationPersistence: inflRho,
    annualContrib: annualContribYear0,
    annualContribLastYear,
    years,
    crisisStartY,
    preset,
    N,
  }
}
