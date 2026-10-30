import { calc } from './calc'
import { getCountry } from './countries'
import { drainFromGroups, withdrawalGroups } from './drawdown'
import {
  applyCholesky,
  contributionWeightedMix,
  FACTOR_CHOLESKY,
  FACTOR_SIGMAS,
  productSigmaFromMix,
  resolveFactorMix,
  studentTScale,
  type FactorMix,
} from './factorModel'
import { MC_PATH_COUNT, MC_SWR_PATH_COUNT } from './mcConfig'
import {
  countryInflationVolatility,
  nextAr1InflationRate,
  resolveInflationParams,
} from './inflation'
import { effectiveReturnRate, effectiveRetirementReturn } from './returns'
import type { AppState, ProductKey } from './types'

/**
 * Stylised equity crisis paths. `labelKey` / `summaryKey` point at the `charts`
 * catalog (`charts:crisis.presets.<id>.label|summary`).
 */
export const CRISIS_PRESETS = {
  mild: {
    labelKey: 'charts:crisis.presets.mild.label',
    summaryKey: 'charts:crisis.presets.mild.summary',
    shocks: [-0.15],
  },
  severe: {
    labelKey: 'charts:crisis.presets.severe.label',
    summaryKey: 'charts:crisis.presets.severe.summary',
    shocks: [-0.37, 0.25],
  },
  dotcom: {
    labelKey: 'charts:crisis.presets.dotcom.label',
    summaryKey: 'charts:crisis.presets.dotcom.summary',
    shocks: [-0.12, -0.21, -0.22],
  },
  stagflation: {
    labelKey: 'charts:crisis.presets.stagflation.label',
    summaryKey: 'charts:crisis.presets.stagflation.summary',
    shocks: [-0.08, -0.08, -0.08, -0.04],
  },
  covid: {
    labelKey: 'charts:crisis.presets.covid.label',
    summaryKey: 'charts:crisis.presets.covid.summary',
    shocks: [-0.2, 0.18],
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
  /** Contribution-weighted product-mean return — informational, drives the median path. */
  avgReturn: number
  /** Portfolio σ derived from the contribution-weighted factor mix (equity/bonds/cash). */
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
  /**
   * Per-path ending balance at lifeExp (the final simulated column), in real terms
   * when `state.realMode` is set (deflated by each path's own cumulative inflation),
   * nominal otherwise. Length = N, in path order (aligns with `depletionAges`).
   * Feeds an ending-balance distribution / retirement-wealth table.
   */
  endingBalances: number[]
  /** Contribution-weighted portfolio factor mix (equity/bonds/cash) used for σ derivation. */
  portfolioMix: FactorMix
}

/** Overrides for tornado-style what-ifs. Empty object = use country defaults. */
export interface RunMonteCarloOptions {
  inflationSigma?: number
  inflationPersistence?: number
  /**
   * When true, `inflationSigma` overrides do not perturb the MC RNG seed so return
   * paths stay fixed while only inflation shocks change (tornado σ row).
   */
  isolateInflationSigma?: boolean
  /**
   * When true, run as if the crisis were enabled (same seed, same preset) but DON'T apply the
   * crisis shock — yielding a baseline whose RNG stream is identical to the crisis run save for the
   * forced equity years. Lets the UI diff crisis-on vs crisis-off as a pure crisis effect with no
   * Monte-Carlo sampling noise. No-op unless `state.mcCrisis.enabled`.
   */
  disableCrisisShock?: boolean
  /**
   * Number of simulated paths. Defaults to `MC_PATH_COUNT` (the displayed fan/bands/headline).
   * The SWR binary search overrides this with the cheaper `MC_SWR_PATH_COUNT` so its ~14 runs
   * stay fast — its result is already framed as ±0.5pp-noisy, so it doesn't need the full count.
   */
  paths?: number
}

/** Inputs to the deterministic MC seed — the values that should reshape the return paths. */
interface SeedParams {
  yearsTotal: number
  yearsToRetire: number
  avgReturn: number
  annualContribYear0: number
  startingBalanceTotal: number
  inflSigma: number
  inflRho: number
  modelInflationVolatility: boolean
  retirementReturn: number
  portfolioMix: FactorMix
  withdrawalStrategy: AppState['withdrawalStrategy']
  crisisEnabled: boolean
  crisisAge: number
  presetShockCount: number
  isolateInflationSigma: boolean
}

/**
 * Deterministic 32-bit MC seed mixed from the inputs that should change the return paths, so
 * identical inputs reproduce identical bands across renders.
 *
 * NB: `withdrawalRate` / `withdrawalMode` are deliberately NOT in the seed — the return paths
 * must stay identical as the rate varies so that success(rate) is monotonic, which
 * `maxSustainableWithdrawalRate` relies on for its binary search. `crisis.enabled` still drives
 * the seed even when the shock is suppressed (`disableCrisisShock`), so that baseline shares the
 * crisis run's exact RNG stream.
 *
 * `>>> 0` coerces the (possibly very large) sum into the UNSIGNED 32-bit integer mulberry32
 * expects (a signed `| 0` could otherwise leave it negative).
 */
export function computeSeed(p: SeedParams): number {
  return (
    (p.yearsTotal * 1009 +
      p.yearsToRetire * 37 +
      Math.round(p.avgReturn * 10000) +
      Math.round(p.annualContribYear0) +
      Math.round(p.startingBalanceTotal) * 23 +
      Math.round((p.isolateInflationSigma ? 0 : p.inflSigma) * 100000) * 13 +
      Math.round(p.inflRho * 1000) * 17 +
      (p.modelInflationVolatility ? 1 : 0) * 19 +
      Math.round(p.retirementReturn * 10000) * 41 +
      Math.round(p.portfolioMix.equity * 10000) * 53 +
      Math.round(p.portfolioMix.bonds * 10000) * 59 +
      (p.withdrawalStrategy === 'taxEfficient'
        ? 71
        : p.withdrawalStrategy === 'taxableFirst'
          ? 113
          : 0) +
      (p.crisisEnabled ? p.crisisAge * 31 + p.presetShockCount * 7 + 991 : 0)) >>>
    0
  )
}

/**
 * mulberry32 PRNG (full 2^32 period, well-distributed) paired with a cached-spare Box–Muller
 * `gauss()` that produces TWO independent normals per uniform pair (using both the cos and sin
 * outputs). `gauss()` is invoked a constant number of times per simulated year (1 inflation +
 * 3 factor shocks + FACTOR_T_DOF for the shared Student-t χ² scaler, crisis or not), so the
 * cached-spare cadence stays deterministic and the stream aligned. Deterministic given the seed,
 * so identical inputs reproduce identical bands.
 */
export function makeRng(seed: number): { rand: () => number; gauss: () => number } {
  let s = seed
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  let spareNormal: number | null = null
  const gauss = () => {
    if (spareNormal !== null) {
      const v = spareNormal
      spareNormal = null
      return v
    }
    const r = Math.sqrt(-2 * Math.log(rand() + 1e-9))
    const theta = 2 * Math.PI * rand()
    spareNormal = r * Math.sin(theta)
    return r * Math.cos(theta)
  }
  return { rand, gauss }
}

/** Per-run constants shared by every simulated path (everything `simulatePath` reads). */
interface PathContext {
  state: AppState
  products: ReturnType<typeof getCountry>['products']
  productKeys: ProductKey[]
  productMeans: Record<ProductKey, number>
  productMixes: Record<ProductKey, FactorMix>
  portfolioMix: FactorMix
  avgReturn: number
  inflMean: number
  inflRho: number
  inflShockSd: number
  crisisOverride: Record<number, number>
  drawdownGroups: ReturnType<typeof withdrawalGroups>
  yearsTotal: number
  yearsInRet: number
}

/**
 * Simulate one Monte Carlo path: year-by-year accumulation then drawdown. Consumes `gauss` in a
 * fixed cadence per year (1 inflation + 3 factor shocks + FACTOR_T_DOF for the Student-t scaler)
 * so the caller's RNG stream stays aligned across paths. Returns the per-year total `row`, the
 * cumulative-inflation `dRow`, and the mid-retirement `depletionAge` (null if the pot survived
 * to lifeExp).
 */
function simulatePath(
  ctx: PathContext,
  gauss: () => number,
): { row: number[]; dRow: number[]; depletionAge: number | null } {
  const {
    state,
    products,
    productKeys,
    productMeans,
    productMixes,
    portfolioMix,
    avgReturn,
    inflMean,
    inflRho,
    inflShockSd,
    crisisOverride,
    drawdownGroups,
    yearsTotal,
    yearsInRet,
  } = ctx

  const balances: Record<ProductKey, number> = {}
  for (const k of productKeys) balances[k] = state.products[k]?.initialBalance ?? 0
  let inflPrev = inflMean
  let cumInfl = 1
  const totalStart = sumValues(balances)
  const row = [totalStart]
  const dRow = [1]
  let plannedMonthlyReal = 0
  // Set once at the retirement transition (per path): the scalar nominal return the
  // portfolio grows at during drawdown (= retirementReturn − fees, the same rate the
  // deterministic engine uses) and the glidepath volatility scaler. See that block below.
  let rDrawAnnual = state.retirementReturn
  let drawNoiseScale = 1
  let depletionAge: number | null = null

  for (let y = 1; y <= yearsTotal; y++) {
    const rate = nextAr1InflationRate(inflPrev, inflMean, inflRho, inflShockSd, gauss)
    inflPrev = rate
    cumInfl *= 1 + rate

    // Always draw three IID standard normals so the RNG stream stays stable whether or
    // not a year is a crisis year. Cholesky correlates them with FACTOR_CORR.
    const z: [number, number, number] = [gauss(), gauss(), gauss()]
    const u = applyCholesky(FACTOR_CHOLESKY, z)
    // Fatten the tails: scale the correlated factor vector into a unit-variance multivariate
    // Student-t (df = FACTOR_T_DOF). A single shared χ² draw gives the three factors joint tail
    // dependence (crashes hit equity/bonds/cash together) without changing their variance or
    // correlation. Always drawn — even in crisis years where u[0] is overridden — so the per-year
    // RNG cadence stays constant and the run stays deterministic.
    const tScale = studentTScale(gauss)
    u[0] *= tScale
    u[1] *= tScale
    u[2] *= tScale

    const crisisE: number | undefined = crisisOverride[y]
    const ageNow = state.currentAge + y
    const inDrawdown = ageNow > state.retireAge

    // Returns this year. The mean-zero noise term is
    //   w_eq·σ_eq·u_e + w_bd·σ_bd·u_b + w_cash·σ_cash·u_c
    // (in a crisis year the equity factor delivers `crisisE` directly, expressed as a
    // deviation from the accumulation mean so a 100%-equity weight lands on crisisE).
    //
    // ACCUMULATION: each product grows around its own mean with its own factor noise.
    // DRAWDOWN: every product instead grows at the single scalar retirement return
    // `rDrawAnnual` (= retirementReturn − fees) plus one portfolio-level shock, mirroring
    // the deterministic engine's single `retirementRateMonthly`. So lowering
    // `retirementReturn` now slows the simulated pot in MC exactly as it does deterministically,
    // and `drawNoiseScale` shrinks the shock to model the implied glidepath de-risking.
    const r_p: Record<ProductKey, number> = {}
    if (inDrawdown) {
      let pNoise = 0
      if (crisisE !== undefined) {
        pNoise += portfolioMix.equity * (crisisE - avgReturn)
      } else {
        pNoise += portfolioMix.equity * FACTOR_SIGMAS.equity * u[0]
      }
      pNoise += portfolioMix.bonds * FACTOR_SIGMAS.bonds * u[1]
      pNoise += portfolioMix.cash * FACTOR_SIGMAS.cash * u[2]
      const rDraw = rDrawAnnual + drawNoiseScale * pNoise
      for (const k of productKeys) r_p[k] = rDraw
    } else {
      for (const p of products) {
        const mix = productMixes[p.key]
        const mean = productMeans[p.key]
        let noise = 0
        if (crisisE !== undefined) {
          noise += mix.equity * (crisisE - mean)
        } else {
          noise += mix.equity * FACTOR_SIGMAS.equity * u[0]
        }
        noise += mix.bonds * FACTOR_SIGMAS.bonds * u[1]
        noise += mix.cash * FACTOR_SIGMAS.cash * u[2]
        r_p[p.key] = mean + noise
      }
    }

    if (!inDrawdown) {
      // Accumulation. Contributions use the prior year's cumulative inflation —
      // matches the deterministic `annualInvestedForYear(state, y-1)` indexing.
      const contribs = calc.annualInvestedPerProductWithScale(
        state,
        dRow[y - 1],
        Math.max(0, y - 1),
      )
      for (const k of productKeys) {
        balances[k] = balances[k] * (1 + r_p[k]) + (contribs[k] ?? 0)
        // Floor the post-contribution balance, mirroring the drawdown clamp below: a single
        // crisis year with r_p < −1 would otherwise push a product balance negative and bias
        // the lower percentile bands. A liability-free pension pot can't go below zero.
        if (balances[k] < 0) balances[k] = 0
      }
      if (ageNow === state.retireAge) {
        const portfolio = sumValues(balances)
        // Per-path fee-adjusted retirement return (retirementReturn − balance-weighted fees).
        // Drives BOTH the PMT-implied draw AND the drawdown growth above, so each path's
        // pre-retirement luck feeds through consistently.
        rDrawAnnual = effectiveRetirementReturn(state, balances)
        // Glidepath de-risking scaler for drawdown volatility. We treat the retirement
        // portfolio as a blend of the accumulation portfolio and (≈zero-real-return) cash
        // that reproduces `rDrawAnnual`; the same blend weight scales the return shock. A
        // retirement return at the cash floor (≈ inflation) ⇒ ~no volatility; one equal to
        // the accumulation mean ⇒ full accumulation volatility. Clamped to [0, 1].
        const excess = avgReturn - inflMean
        drawNoiseScale =
          excess > 1e-6 ? Math.min(1, Math.max(0, (rDrawAnnual - inflMean) / excess)) : 1
        plannedMonthlyReal = calc.plannedMonthlyRealForMode(
          state,
          portfolio,
          cumInfl,
          rDrawAnnual,
          inflMean,
          yearsInRet,
        )
      }
    } else {
      // Drawdown. `r_p[k]` is the same scalar retirement return + de-risked shock for every
      // product this year (mirroring the deterministic engine's single rate). Grow first,
      // then withdraw following the user-chosen sequencing strategy (proRata / taxableFirst /
      // taxEfficient). Annual-step vs. the monthly inner loop in calc.simulate — intentional
      // speed trade-off for MC.
      for (const k of productKeys) {
        balances[k] = balances[k] * (1 + r_p[k])
        if (balances[k] < 0) balances[k] = 0
      }
      const annualDrawNom = plannedMonthlyReal * 12 * cumInfl
      const shortfall = drainFromGroups(balances, drawdownGroups, annualDrawNom)
      // Only flag mid-retirement depletion. MC is annual-step, so a shortfall in the
      // lifeExp year just means PMT consumed the balance as designed. Threshold is
      // relative to the annual draw so it works at any currency scale.
      if (shortfall > Math.max(1e-6, annualDrawNom * 1e-6) && ageNow < state.lifeExp) {
        depletionAge ??= ageNow
      }
    }
    row.push(sumValues(balances))
    dRow.push(cumInfl)
  }

  return { row, dRow, depletionAge }
}

/**
 * Type-7 (linear-interpolation) quantile of an already-ascending-sorted array — the same
 * definition NumPy / R / Excel `PERCENTILE.INC` use. Interpolating between the two bracketing
 * order statistics (rather than snapping to a single `col[floor(N·p)]`) removes the ~±0.5pp
 * step jitter the single-order-statistic estimator produced at N≈200, so the p05/p95 bands move
 * smoothly as inputs change instead of jumping a whole path's width.
 */
export function quantileSorted(sorted: number[], p: number): number {
  const n = sorted.length
  if (n === 0) return 0
  if (n === 1) return sorted[0]
  const h = (n - 1) * Math.min(1, Math.max(0, p))
  const lo = Math.floor(h)
  const hi = Math.min(n - 1, lo + 1)
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo])
}

/** Reduce the raw per-path columns to percentile bands + ending balances + survival stats. */
function summarizePaths(params: {
  sims: number[][]
  deflators: number[][]
  depletionAges: (number | null)[]
  realMode: boolean
  currentAge: number
  yearsTotal: number
  N: number
}): {
  bands: McBand[]
  endingBalances: number[]
  successRate: number
  medianDepletionAge: number | null
} {
  const { sims, deflators, depletionAges, realMode, currentAge, yearsTotal, N } = params

  if (realMode) {
    // Deflate each path by its own cumulative inflation before taking percentiles —
    // otherwise bands would reflect only return variance, not inflation variance.
    for (let s = 0; s < N; s++) {
      for (let y = 0; y <= yearsTotal; y++) sims[s][y] /= deflators[s][y]
    }
  }

  const bands: McBand[] = []
  for (let y = 0; y <= yearsTotal; y++) {
    const col = sims.map((s) => s[y]).sort((a, b) => a - b)
    const q = (p: number) => quantileSorted(col, p)
    bands.push({
      age: currentAge + y,
      p05: q(0.05),
      p25: q(0.25),
      p50: q(0.5),
      p75: q(0.75),
      p95: q(0.95),
    })
  }

  // Final simulated column (lifeExp) per path — already deflated above when realMode.
  const endingBalances = sims.map((s) => s[yearsTotal])

  const survivedCount = depletionAges.filter((a) => a === null).length
  const successRate = survivedCount / N
  const depletedAges = depletionAges.filter((a): a is number => a !== null).sort((a, b) => a - b)
  const medianDepletionAge =
    depletedAges.length > N / 2 ? depletedAges[Math.floor(depletedAges.length / 2)] : null

  return { bands, endingBalances, successRate, medianDepletionAge }
}

export function runMonteCarlo(state: AppState, opts: RunMonteCarloOptions = {}): MonteCarloResult {
  const country = getCountry(state.countryId)
  const yearsTotal = Math.max(1, state.lifeExp - state.currentAge)
  const yearsToRetire = Math.max(0, state.retireAge - state.currentAge)
  const yearsInRet = Math.max(1, state.lifeExp - state.retireAge)

  // Per-product means stay anchored to the user-set return slider (via effectiveReturnRate);
  // factor mix determines the noise structure, not the mean.
  const productKeys: ProductKey[] = country.products.map((p) => p.key)
  const productMeans: Record<ProductKey, number> = {}
  const productMixes: Record<ProductKey, FactorMix> = {}
  for (const p of country.products) {
    productMeans[p.key] = effectiveReturnRate(state.products[p.key], p, state.inflation)
    productMixes[p.key] = resolveFactorMix(p)
  }

  const totalContrib = calc.totalMonthlyContrib(state)
  let avgReturn = 0
  if (totalContrib > 0) {
    for (const p of country.products) {
      const w = state.products[p.key].monthly / totalContrib
      avgReturn += w * productMeans[p.key]
    }
  } else {
    avgReturn = 0.05
  }
  const portfolioMix = contributionWeightedMix(state)
  const sd = productSigmaFromMix(portfolioMix)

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

  const drawdownGroups = withdrawalGroups(state)

  const crisis = state.mcCrisis
  const preset = CRISIS_PRESETS[crisis.type] || CRISIS_PRESETS.severe
  // Crisis can land in early drawdown — the canonical sequence-of-returns kill zone.
  const crisisStartY = Math.max(
    1,
    Math.min(yearsTotal - preset.shocks.length, crisis.age - state.currentAge),
  )
  const crisisOverride: Record<number, number> = {}
  // `crisis.enabled` still drives the seed (below) even when the shock is suppressed, so the
  // disableCrisisShock baseline shares the crisis run's exact RNG stream.
  if (crisis.enabled && !opts.disableCrisisShock) {
    preset.shocks.forEach((shock, i) => {
      crisisOverride[crisisStartY + i] = shock
    })
  }

  const seed = computeSeed({
    yearsTotal,
    yearsToRetire,
    avgReturn,
    annualContribYear0,
    startingBalanceTotal,
    inflSigma,
    inflRho,
    modelInflationVolatility: state.modelInflationVolatility,
    retirementReturn: state.retirementReturn,
    portfolioMix,
    withdrawalStrategy: state.withdrawalStrategy,
    crisisEnabled: crisis.enabled,
    crisisAge: crisis.age,
    presetShockCount: preset.shocks.length,
    isolateInflationSigma: opts.isolateInflationSigma ?? false,
  })
  const { gauss } = makeRng(seed)

  const N = Math.max(1, opts.paths ?? MC_PATH_COUNT)
  const sims: number[][] = []
  // Per-path cumulative inflation factor at each year-end (index 0 = today = 1).
  // Used to scale contributions (when `scaleContributionsWithInflation`) and to deflate
  // nominal balances to real terms in `realMode`.
  const deflators: number[][] = []
  const depletionAges: (number | null)[] = []

  const ctx: PathContext = {
    state,
    products: country.products,
    productKeys,
    productMeans,
    productMixes,
    portfolioMix,
    avgReturn,
    inflMean,
    inflRho,
    inflShockSd,
    crisisOverride,
    drawdownGroups,
    yearsTotal,
    yearsInRet,
  }

  for (let s = 0; s < N; s++) {
    const path = simulatePath(ctx, gauss)
    sims.push(path.row)
    deflators.push(path.dRow)
    depletionAges.push(path.depletionAge)
  }

  const { bands, endingBalances, successRate, medianDepletionAge } = summarizePaths({
    sims,
    deflators,
    depletionAges,
    realMode: state.realMode,
    currentAge: state.currentAge,
    yearsTotal,
    N,
  })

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
    endingBalances,
    portfolioMix,
  }
}

export interface InflationVolTornado {
  /** p05 real portfolio at retirement with inflation σ = 0 (the upside leg). */
  lowSigmaP05: number
  /** p05 real portfolio at retirement with inflation σ = 2× the country default (downside leg). */
  highSigmaP05: number
  /** The active country's default annual inflation σ (drives the row label). */
  defaultSigma: number
  /** Band index at retirement (= yearsToRetire); identical across σ settings. */
  retireIdx: number
}

/**
 * Inputs for the tornado's inflation-σ row: the 5th-percentile *real* portfolio at
 * retirement with inflation volatility turned off vs doubled, on the *same* return
 * paths (`isolateInflationSigma`, so only inflation shocks differ). Two `MC_PATH_COUNT`-path runs;
 * the Visuals worker runs them off the main thread. Returns null when the active
 * country has no inflation-volatility model (σ = 0), where the row is meaningless.
 *
 * `yearsToRetire` is independent of σ, so the at-retirement band index is taken from the
 * low-σ run — a third "baseline σ" run only to read that index would be redundant.
 */
export function inflationVolatilityTornado(state: AppState): InflationVolTornado | null {
  const defaultSigma = countryInflationVolatility(getCountry(state.countryId)).sigma
  if (defaultSigma <= 0) return null
  const opts = { isolateInflationSigma: true } as const
  const low = runMonteCarlo(state, { inflationSigma: 0, ...opts })
  const high = runMonteCarlo(state, { inflationSigma: defaultSigma * 2, ...opts })
  const retireIdx = low.yearsToRetire
  return {
    lowSigmaP05: low.bands[retireIdx].p05,
    highSigmaP05: high.bands[retireIdx].p05,
    defaultSigma,
    retireIdx,
  }
}

function sumValues(balances: Record<ProductKey, number>): number {
  let t = 0
  for (const k in balances) t += balances[k]
  return t
}

/** Lowest and highest fixed withdrawal rates the SWR search will consider. */
const SWR_SEARCH_FLOOR = 0.005
const SWR_SEARCH_CEIL = 0.15

export interface MaxSustainableRateResult {
  /** Highest fixed withdrawal rate whose MC success rate ≥ `confidence`, or null if even the floor fails. */
  rate: number | null
  /** Confidence threshold used (e.g. 0.9). */
  confidence: number
  /** Paths per run behind the search (`MC_SWR_PATH_COUNT`) — drives the ±-noise framing of `rate`. */
  paths: number
}

/**
 * Highest fixed withdrawal rate (% of the at-retirement pot, real-constant) whose
 * Monte Carlo plan-success rate still clears `confidence` — the "max sustainable
 * withdrawal rate at 90% confidence" / 4%-rule headline.
 *
 * `successRate` is monotonically non-increasing in the withdrawal rate at fixed
 * return paths (a larger draw can only deplete a path weakly sooner, never later),
 * and the MC seed ignores the rate, so a binary search is exact up to its precision.
 *
 * Runs at the cheaper `MC_SWR_PATH_COUNT` (not the full display count): ~14 simulations
 * per result would otherwise dominate the worker, and the rate is shown rounded to the
 * ±0.5pp Monte-Carlo noise at that count anyway.
 */
export function maxSustainableWithdrawalRate(
  state: AppState,
  confidence = 0.9,
): MaxSustainableRateResult {
  const successAt = (rate: number) =>
    runMonteCarlo(
      { ...state, withdrawalMode: 'fixedRate', withdrawalRate: rate },
      { paths: MC_SWR_PATH_COUNT },
    ).successRate

  // If even the floor rate can't clear the bar, there is no sustainable rate here.
  if (successAt(SWR_SEARCH_FLOOR) < confidence)
    return { rate: null, confidence, paths: MC_SWR_PATH_COUNT }
  // If the ceiling still clears it, the plan is over-funded for this search range.
  if (successAt(SWR_SEARCH_CEIL) >= confidence)
    return { rate: SWR_SEARCH_CEIL, confidence, paths: MC_SWR_PATH_COUNT }

  let lo = SWR_SEARCH_FLOOR
  let hi = SWR_SEARCH_CEIL
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2
    if (successAt(mid) >= confidence) lo = mid
    else hi = mid
  }
  // `lo` is the highest tested rate known to clear `confidence`.
  return { rate: lo, confidence, paths: MC_SWR_PATH_COUNT }
}
