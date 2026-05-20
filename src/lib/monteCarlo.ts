import { calc } from './calc'
import { getCountry } from './countries'
import { nextAr1InflationRate, resolveInflationParams } from './inflation'
import { effectiveReturnRate } from './returns'
import type { AppState } from './types'

export const CRISIS_PRESETS = {
  mild: { label: 'Mild recession', shocks: [-0.15], summary: 'one −15% year (1990-style)' },
  severe: {
    label: 'Severe crisis',
    shocks: [-0.37, 0.25],
    summary: '2008-style: −37% then +25% rebound',
  },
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
  /** Total years simulated (currentAge → lifeExp). */
  years: number
  /** Years from now to retirement (= retireAge − currentAge). */
  yearsToRetire: number
  crisisStartY: number
  preset: (typeof CRISIS_PRESETS)[keyof typeof CRISIS_PRESETS]
  N: number
  /** Share of paths whose portfolio is still > 0 at lifeExp. */
  successRate: number
  /** Median depletion age across paths that depleted before lifeExp; null if ≥ half survived. */
  medianDepletionAge: number | null
  /** Per-path depletion age (null = survived to lifeExp). Length = N. */
  depletionAges: (number | null)[]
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
  const yearsTotal = Math.max(1, state.lifeExp - state.currentAge)
  const yearsToRetire = Math.max(0, state.retireAge - state.currentAge)
  const yearsInRet = Math.max(1, state.lifeExp - state.retireAge)
  const totalContrib = calc.totalMonthlyContrib(state)
  let avgReturn = 0
  if (totalContrib > 0) {
    for (const p of country.products) {
      const w = state.products[p.key].monthly / totalContrib
      avgReturn += w * effectiveReturnRate(state.products[p.key], p, state.inflation)
    }
  } else {
    avgReturn = 0.05
  }
  const sd = 0.04 + equityShareProxy(state) * 0.13

  const infl = resolveInflationParams(state, country, opts)
  const inflMean = infl.mean
  const inflSigma = infl.sigma
  const inflRho = infl.rho
  const inflShockSd = infl.shockSd

  const annualContribYear0 = calc.annualInvestedForYear(state, 0)
  const annualContribLastYear =
    yearsToRetire > 0
      ? calc.annualInvestedForYear(state, Math.max(0, yearsToRetire - 1))
      : annualContribYear0
  const startingBalanceTotal = Object.values(state.products).reduce(
    (a, p) => a + (p.initialBalance ?? 0),
    0,
  )

  const crisis = state.mcCrisis
  const preset = CRISIS_PRESETS[crisis.type] || CRISIS_PRESETS.severe
  // Crisis can now hit anywhere from age+1 through the last possible window before lifeExp —
  // including early-retirement years, which is where sequence-of-returns risk is most acute.
  const crisisStartY = Math.max(
    1,
    Math.min(yearsTotal - preset.shocks.length, crisis.age - state.currentAge),
  )
  const crisisOverride: Record<number, number> = {}
  if (crisis.enabled) {
    preset.shocks.forEach((shock, i) => {
      crisisOverride[crisisStartY + i] = shock
    })
  }

  let seed =
    (yearsTotal * 1009 +
      yearsToRetire * 37 +
      Math.round(avgReturn * 10000) +
      Math.round(annualContribYear0) +
      Math.round(startingBalanceTotal) * 23 +
      Math.round(inflSigma * 100000) * 13 +
      Math.round(inflRho * 1000) * 17 +
      (state.modelInflationVolatility ? 1 : 0) * 19 +
      Math.round(state.retirementReturn * 10000) * 41 +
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
  const depletionAges: (number | null)[] = []
  for (let s = 0; s < N; s++) {
    let bal = startingBalanceTotal
    let inflPrev = inflMean
    let cumInfl = 1
    const row = [bal]
    const dRow = [1]
    // Per-path planned real-constant monthly draw, fixed at retirement based on that path's
    // realized portfolio + cumulative inflation. Returns stay stochastic in drawdown so
    // sequence-of-returns risk shows up as depletion.
    let plannedMonthlyReal = 0
    let depletionAge: number | null = null
    for (let y = 1; y <= yearsTotal; y++) {
      const rate = nextAr1InflationRate(inflPrev, inflMean, inflRho, inflShockSd, gauss)
      inflPrev = rate
      cumInfl *= 1 + rate

      const r = crisisOverride[y] ?? avgReturn + sd * gauss()
      const ageNow = state.currentAge + y
      if (ageNow <= state.retireAge) {
        // Accumulation. Contributions use the prior year's cumulative inflation —
        // matches the deterministic `annualInvestedForYear(state, y-1)` indexing.
        const add = calc.annualInvestedWithScale(state, dRow[y - 1])
        bal = bal * (1 + r) + add
        if (ageNow === state.retireAge) {
          // Plan: at retirement compute the constant-real monthly draw the retiree commits to,
          // using this path's actual retirement balance and inflation, with an *assumed* mean
          // forward inflation (retiree doesn't know future shocks). Real return is derived from
          // the user's `retirementReturn` slider.
          plannedMonthlyReal = calc.plannedMonthlyReal(
            bal,
            cumInfl,
            state.retirementReturn,
            inflMean,
            yearsInRet,
          )
        }
      } else {
        // Drawdown. Nominal draw escalates with realized cumulative inflation so real spending
        // stays exactly = plannedMonthlyReal each year. Returns are stochastic ⇒ depletion is possible.
        const annualDrawNom = plannedMonthlyReal * 12 * cumInfl
        bal = bal * (1 + r) - annualDrawNom
        if (bal <= 0) {
          bal = 0
          depletionAge ??= ageNow
        }
      }
      row.push(bal)
      dRow.push(cumInfl)
    }
    sims.push(row)
    deflators.push(dRow)
    depletionAges.push(depletionAge)
  }

  if (state.realMode) {
    // Deflate each path by its own cumulative inflation before taking percentiles —
    // otherwise the bands would only reflect return variance, not inflation variance.
    for (let s = 0; s < N; s++) {
      for (let y = 0; y <= yearsTotal; y++) sims[s][y] /= deflators[s][y]
    }
  }

  const bands: McBand[] = []
  for (let y = 0; y <= yearsTotal; y++) {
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

  const survivedCount = depletionAges.filter((a) => a === null).length
  const successRate = survivedCount / N
  const depletedAges = depletionAges.filter((a): a is number => a !== null).sort((a, b) => a - b)
  const medianDepletionAge =
    depletedAges.length > N / 2 ? depletedAges[Math.floor(depletedAges.length / 2)] : null

  return {
    bands,
    avgReturn,
    sd,
    inflationSigma: inflSigma,
    inflationPersistence: inflRho,
    annualContrib: annualContribYear0,
    annualContribLastYear,
    years: yearsTotal,
    yearsToRetire,
    crisisStartY,
    preset,
    N,
    successRate,
    medianDepletionAge,
    depletionAges,
  }
}
