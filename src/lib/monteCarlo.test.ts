import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { getCountry } from './countries'
import { countryInflationVolatility } from './inflation'
import {
  computeSeed,
  inflationVolatilityTornado,
  makeRng,
  maxSustainableWithdrawalRate,
  quantileSorted,
  runMonteCarlo,
} from './monteCarlo'
import { FACTOR_T_DOF, studentTScale } from './factorModel'
import { MC_SWR_PATH_COUNT } from './mcConfig'

const SEED_PARAMS = {
  yearsTotal: 60,
  yearsToRetire: 35,
  avgReturn: 0.06,
  annualContribYear0: 60000,
  startingBalanceTotal: 100000,
  inflSigma: 0.02,
  inflRho: 0.5,
  modelInflationVolatility: true,
  retirementReturn: 0.04,
  portfolioMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
  withdrawalStrategy: 'proRata' as const,
  crisisEnabled: false,
  crisisAge: 70,
  presetShockCount: 2,
  isolateInflationSigma: false,
}

function bandWidthAt(bands: ReturnType<typeof runMonteCarlo>['bands'], idx: number) {
  return bands[idx].p95 - bands[idx].p05
}

describe('runMonteCarlo — AR(1) inflation', () => {
  it('reports the inflation σ/ρ actually used (country default)', () => {
    const ua = defaultState('ua')
    const mc = runMonteCarlo(ua)
    // UA defaults: σ = 0.07, ρ = 0.65
    expect(mc.inflationSigma).toBeCloseTo(0.07, 6)
    expect(mc.inflationPersistence).toBeCloseTo(0.65, 6)
  })

  it('honors caller-supplied inflation overrides', () => {
    const ua = defaultState('ua')
    const mc = runMonteCarlo(ua, { inflationSigma: 0, inflationPersistence: 0 })
    expect(mc.inflationSigma).toBe(0)
    expect(mc.inflationPersistence).toBe(0)
  })

  it('uses sigma = 0 when modelInflationVolatility is off', () => {
    const ua = { ...defaultState('ua'), modelInflationVolatility: false }
    const mc = runMonteCarlo(ua)
    expect(mc.inflationSigma).toBe(0)
  })

  it('produces sensible real-mode bands with σ = 0 (deterministic deflation)', () => {
    // When inflation noise is off, every path has the same deflator (1 + mean)^y, so the
    // per-path deflation in `realMode` is equivalent to a single end-of-run deflator.
    const ua = { ...defaultState('ua'), realMode: true }
    const mc = runMonteCarlo(ua, { inflationSigma: 0 })
    // Probe at retirement (peak pot): the amortised draw now depletes the median to ~0 by
    // lifeExp (drawdown grows at retirementReturn, matching the PMT assumption), so the terminal
    // year carries no band signal. At retirement the real p50 is a sensible positive number with
    // a meaningful return-driven p05–p95 spread.
    const retireIdx = mc.yearsToRetire
    const b = mc.bands[retireIdx]
    expect(Number.isFinite(b.p50)).toBe(true)
    expect(b.p50).toBeGreaterThan(0)
    // Percentiles must be ordered, not just p95 > p05.
    expect(b.p05).toBeLessThanOrEqual(b.p50)
    expect(b.p50).toBeLessThanOrEqual(b.p95)
    expect(b.p95).toBeGreaterThan(b.p05)
  })

  it('inflation σ > 0 widens real-mode bands vs σ = 0 (UA defaults)', () => {
    const ua = { ...defaultState('ua'), realMode: true }
    const mcNoVol = runMonteCarlo(ua, { inflationSigma: 0 })
    const mcDefault = runMonteCarlo(ua)
    const retireIdx = mcNoVol.yearsToRetire
    // High UA inflation σ should materially widen the p05–p95 spread at retirement.
    expect(bandWidthAt(mcDefault.bands, retireIdx)).toBeGreaterThan(
      bandWidthAt(mcNoVol.bands, retireIdx) * 1.05,
    )
  })

  it.each(['cz', 'ua', 'us', 'es'] as const)(
    'inflation σ shifts real-mode p05 at retirement (%s)',
    (countryId) => {
      const s = { ...defaultState(countryId), realMode: true }
      const sigma = countryInflationVolatility(getCountry(countryId)).sigma
      const retireIdx = s.retireAge - s.currentAge
      const mcNoVol = runMonteCarlo(s, { inflationSigma: 0 })
      const mcHigh = runMonteCarlo(s, { inflationSigma: sigma * 2 })
      expect(Math.abs(mcNoVol.bands[retireIdx].p05 - mcHigh.bands[retireIdx].p05)).toBeGreaterThan(
        0,
      )
      // Tornado row compares σ=0 vs ×2σ on the same return paths (isolateInflationSigma).
      const iso = { isolateInflationSigma: true } as const
      const mcNoVolIso = runMonteCarlo(s, { inflationSigma: 0, ...iso })
      const mcHighIso = runMonteCarlo(s, { inflationSigma: sigma * 2, ...iso })
      expect(mcNoVolIso.bands[retireIdx].p05).toBeGreaterThan(mcHighIso.bands[retireIdx].p05)
    },
  )

  it('is deterministic for fixed inputs', () => {
    const ua = defaultState('ua')
    const a = runMonteCarlo(ua)
    const b = runMonteCarlo(ua)
    expect(a.bands[a.bands.length - 1].p50).toBe(b.bands[b.bands.length - 1].p50)
  })
})

describe('runMonteCarlo — full-life simulation', () => {
  it('extends bands all the way to life expectancy', () => {
    const s = defaultState('cz')
    const mc = runMonteCarlo(s)
    expect(mc.bands[0].age).toBe(s.currentAge)
    expect(mc.bands[mc.bands.length - 1].age).toBe(s.lifeExp)
    expect(mc.years).toBe(s.lifeExp - s.currentAge)
    expect(mc.yearsToRetire).toBe(s.retireAge - s.currentAge)
  })

  it('reports plan success rate in [0, 1] with one depletion entry per path', () => {
    const s = defaultState('cz')
    const mc = runMonteCarlo(s)
    expect(mc.successRate).toBeGreaterThanOrEqual(0)
    expect(mc.successRate).toBeLessThanOrEqual(1)
    expect(mc.depletionAges.length).toBe(mc.N)
    const survivedFromAges = mc.depletionAges.filter((a) => a === null).length / mc.N
    expect(survivedFromAges).toBeCloseTo(mc.successRate, 10)
  })

  it('is deterministic across runs for successRate and medianDepletionAge', () => {
    const s = defaultState('cz')
    const a = runMonteCarlo(s)
    const b = runMonteCarlo(s)
    expect(a.successRate).toBe(b.successRate)
    expect(a.medianDepletionAge).toBe(b.medianDepletionAge)
  })

  it('aggressive draw planning (high retirementReturn assumption) lowers success rate', () => {
    // The planned real-constant monthly draw is computed assuming `state.retirementReturn`
    // as the nominal return. Assuming a much higher rate means a much larger planned draw,
    // which under realistic stochastic returns is more likely to deplete the portfolio early.
    const conservative = { ...defaultState('cz'), retirementReturn: 0.01 }
    const aggressive = { ...defaultState('cz'), retirementReturn: 0.1 }
    const mcCons = runMonteCarlo(conservative)
    const mcAggr = runMonteCarlo(aggressive)
    expect(mcAggr.successRate).toBeLessThan(mcCons.successRate)
  })

  it('tracks depletion ages within the simulated horizon', () => {
    // With aggressive planning some paths should deplete; any recorded depletion age must
    // fall strictly between retireAge and lifeExp (drawdown phase only).
    const s = { ...defaultState('cz'), retirementReturn: 0.1 }
    const mc = runMonteCarlo(s)
    const depleted = mc.depletionAges.filter((a): a is number => a !== null)
    for (const age of depleted) {
      expect(age).toBeGreaterThan(s.retireAge)
      expect(age).toBeLessThanOrEqual(s.lifeExp)
    }
  })
})

function allInto(countryId: string, productKey: string, monthly: number) {
  const s = defaultState(countryId)
  for (const k of Object.keys(s.products)) {
    s.products[k].monthly = k === productKey ? monthly : 0
    s.products[k].initialBalance = 0
  }
  return s
}

describe('runMonteCarlo — 3-factor diversification', () => {
  it('portfolio σ matches the dominant product factor mix', () => {
    const pureEquity = allInto('cz', 'stocks', 2000)
    const pureCash = allInto('cz', 'deposits', 2000)
    const mcEq = runMonteCarlo(pureEquity)
    const mcCash = runMonteCarlo(pureCash)
    // FACTOR_SIGMAS: equity 0.17, cash 0.01 (see src/lib/factorModel.ts).
    expect(mcEq.sd).toBeCloseTo(0.17, 2)
    expect(mcCash.sd).toBeCloseTo(0.01, 2)
    expect(mcEq.portfolioMix.equity).toBeCloseTo(1, 6)
    expect(mcCash.portfolioMix.cash).toBeCloseTo(1, 6)
  })

  it('diversified equity+cash mix yields lower portfolio σ than pure equity', () => {
    const pureEquity = allInto('cz', 'stocks', 2000)
    const mixed = defaultState('cz')
    for (const k of Object.keys(mixed.products)) {
      mixed.products[k].monthly = k === 'stocks' || k === 'deposits' ? 1000 : 0
      mixed.products[k].initialBalance = 0
    }
    const mcPure = runMonteCarlo(pureEquity)
    const mcMix = runMonteCarlo(mixed)
    expect(mcMix.sd).toBeLessThan(mcPure.sd)
    // Should be well below equity σ since cash-correlated noise barely contributes.
    expect(mcMix.sd).toBeLessThan(0.1)
  })

  it('severe crisis depresses equity-heavy median far more than cash-heavy', () => {
    const equityNoCrisis = allInto('cz', 'stocks', 2000)
    const equityCrisis = allInto('cz', 'stocks', 2000)
    equityCrisis.mcCrisis = { enabled: true, type: 'severe', age: equityCrisis.retireAge - 1 }

    const cashNoCrisis = allInto('cz', 'deposits', 2000)
    const cashCrisis = allInto('cz', 'deposits', 2000)
    cashCrisis.mcCrisis = { enabled: true, type: 'severe', age: cashCrisis.retireAge - 1 }

    const retireIdx = (s: ReturnType<typeof defaultState>) => s.retireAge - s.currentAge

    const eq0 = runMonteCarlo(equityNoCrisis).bands[retireIdx(equityNoCrisis)].p50
    const eq1 = runMonteCarlo(equityCrisis).bands[retireIdx(equityCrisis)].p50
    const cs0 = runMonteCarlo(cashNoCrisis).bands[retireIdx(cashNoCrisis)].p50
    const cs1 = runMonteCarlo(cashCrisis).bands[retireIdx(cashCrisis)].p50

    const equityRelDrop = (eq0 - eq1) / Math.max(1, eq0)
    const cashRelDrop = (cs0 - cs1) / Math.max(1, cs0)
    // Equity-only portfolio should lose meaningful value to the −37%/+25% shock at retirement.
    expect(equityRelDrop).toBeGreaterThan(0.12)
    // Cash-only portfolio should be essentially untouched (crisis applies to equity factor only;
    // any movement here comes from the seed mixer reshuffling the RNG stream when crisis flips on).
    expect(Math.abs(cashRelDrop)).toBeLessThan(0.05)
    // And the equity drop must dominate the cash drop by a wide margin.
    expect(equityRelDrop).toBeGreaterThan(Math.abs(cashRelDrop) * 4)
  })

  it('changing portfolio mix perturbs the RNG seed (different bands)', () => {
    const mostlyStocks = allInto('cz', 'stocks', 2000)
    const mostlyDeposits = allInto('cz', 'deposits', 2000)
    const mc1 = runMonteCarlo(mostlyStocks)
    const mc2 = runMonteCarlo(mostlyDeposits)
    // Both σ and the underlying noise sequence change → bands at retirement must differ.
    // (Probe the retirement peak, not lifeExp, where the amortised median depletes to ~0 for both.)
    const retireIdx = mc1.yearsToRetire
    expect(mc1.bands[retireIdx].p50).not.toBe(mc2.bands[retireIdx].p50)
  })

  it('disableCrisisShock yields a same-seed baseline (T3.14 crisis cost)', () => {
    // The crisis-off baseline used to quantify crisis cost shares the crisis run's seed and skips
    // ONLY the equity shock, so the diff is a pure crisis effect — no Monte-Carlo sampling noise.
    const crisisState = allInto('cz', 'stocks', 2000)
    crisisState.mcCrisis = { enabled: true, type: 'severe', age: crisisState.retireAge - 1 }

    const onRun = runMonteCarlo(crisisState)
    const baseline = runMonteCarlo(crisisState, { disableCrisisShock: true })

    // The shock is genuinely applied in the crisis run → bands differ at retirement.
    const retireIdx = onRun.yearsToRetire
    expect(baseline.bands[retireIdx].p50).not.toBe(onRun.bands[retireIdx].p50)
    // Crisis can only hurt (or be neutral): survival is no higher with the shock than without it.
    expect(onRun.successRate).toBeLessThanOrEqual(baseline.successRate)
    // Pre-crisis years are untouched by the shock, so the seed match leaves them byte-identical.
    expect(baseline.bands[1].p50).toBe(onRun.bands[1].p50)

    // No-op unless a crisis is enabled: disableCrisisShock on a crisis-off plan changes nothing.
    const calm = allInto('cz', 'stocks', 2000)
    expect(runMonteCarlo(calm, { disableCrisisShock: true }).bands[retireIdx].p50).toBe(
      runMonteCarlo(calm).bands[retireIdx].p50,
    )
  })

  it('reports the portfolioMix used for σ derivation', () => {
    const s = defaultState('cz')
    const mc = runMonteCarlo(s)
    const sum = mc.portfolioMix.equity + mc.portfolioMix.bonds + mc.portfolioMix.cash
    expect(sum).toBeCloseTo(1, 6)
    expect(mc.portfolioMix.equity).toBeGreaterThan(0)
    expect(mc.portfolioMix.cash).toBeGreaterThan(0)
  })
})

describe('runMonteCarlo — fixed withdrawal rate', () => {
  it('a higher fixed withdrawal rate lowers the plan success rate', () => {
    const low = {
      ...defaultState('cz'),
      withdrawalMode: 'fixedRate' as const,
      withdrawalRate: 0.03,
    }
    const high = { ...low, withdrawalRate: 0.1 }
    const sLow = runMonteCarlo(low).successRate
    const sHigh = runMonteCarlo(high).successRate
    expect(sHigh).toBeLessThan(sLow)
  })

  it('retirementReturn drives drawdown growth (fixed-rate draw is independent of it)', () => {
    // In fixedRate mode the planned draw = withdrawalRate × pot-at-retirement, so it does NOT
    // depend on retirementReturn. The ONLY remaining channel is post-retirement growth — which
    // (post-alignment) now grows the pot at retirementReturn. So a higher retirementReturn must
    // leave a materially larger pot at life expectancy. Pre-alignment MC grew the drawdown pot at
    // per-product accumulation returns and ignored retirementReturn here, so this would fail.
    const base = {
      ...defaultState('cz'),
      withdrawalMode: 'fixedRate' as const,
      withdrawalRate: 0.04,
    }
    const lowRet = runMonteCarlo({ ...base, retirementReturn: 0.0 })
    const highRet = runMonteCarlo({ ...base, retirementReturn: 0.08 })
    const last = lowRet.bands.length - 1
    expect(highRet.bands[last].p50).toBeGreaterThan(lowRet.bands[last].p50 * 1.5)
    // And a higher sustained drawdown return should improve plan survival at a fixed draw.
    expect(highRet.successRate).toBeGreaterThanOrEqual(lowRet.successRate)
  })

  it('success rate is monotonically non-increasing across a sweep of rates', () => {
    const base = { ...defaultState('cz'), withdrawalMode: 'fixedRate' as const }
    const rates = [0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1]
    const successes = rates.map((r) => runMonteCarlo({ ...base, withdrawalRate: r }).successRate)
    for (let i = 1; i < successes.length; i++) {
      expect(successes[i]).toBeLessThanOrEqual(successes[i - 1])
    }
  })
})

describe('maxSustainableWithdrawalRate', () => {
  it('returns a rate whose success ≥ confidence while a notably higher rate fails it', () => {
    const s = defaultState('cz')
    const { rate, confidence, paths } = maxSustainableWithdrawalRate(s, 0.9)
    expect(confidence).toBe(0.9)
    // The search runs at its own (cheaper) path count, so verify at that same count —
    // re-checking at the larger display count would be a different MC sample near the boundary.
    expect(paths).toBe(MC_SWR_PATH_COUNT)
    // CZ defaults are well-funded enough to have *some* sustainable rate.
    expect(rate).not.toBeNull()
    const at = runMonteCarlo(
      { ...s, withdrawalMode: 'fixedRate', withdrawalRate: rate! },
      { paths },
    ).successRate
    expect(at).toBeGreaterThanOrEqual(0.9)
    // For an interior result, a meaningfully higher rate must drop below the bar (the binary
    // search brackets the boundary tightly, so monotonicity guarantees this). If the result
    // pinned at the search ceiling the plan is over-funded and there is no higher rate to test.
    if (rate! < 0.15) {
      const above = runMonteCarlo(
        { ...s, withdrawalMode: 'fixedRate', withdrawalRate: rate! + 0.02 },
        { paths },
      ).successRate
      expect(above).toBeLessThan(0.9)
    }
  })

  it('is deterministic for fixed inputs', () => {
    const s = defaultState('cz')
    expect(maxSustainableWithdrawalRate(s).rate).toBe(maxSustainableWithdrawalRate(s).rate)
  })

  it('returns null when even the floor rate cannot clear confidence (failing plan)', () => {
    // Deeply negative returns destroy the pot in drawdown regardless of how small the draw is,
    // so no fixed withdrawal rate — not even the 0.5% floor — sustains the plan at 90%.
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) s.products[k].returnRate = -0.2
    s.retirementReturn = -0.2
    expect(maxSustainableWithdrawalRate(s, 0.9).rate).toBeNull()
  })
})

describe('inflationVolatilityTornado', () => {
  it('keys off the country default σ, not the display toggle (gating lives in the worker)', () => {
    // CZ has a positive default σ, so the helper returns a row even with the toggle off —
    // the worker, not this pure helper, is responsible for the real-mode / toggle display gate.
    const off = { ...defaultState('cz'), modelInflationVolatility: false }
    expect(countryInflationVolatility(getCountry('cz')).sigma).toBeGreaterThan(0)
    expect(inflationVolatilityTornado(off)).not.toBeNull()
  })

  it('downside p05 falls as inflation σ rises (σ=0 leg ≥ ×2σ leg) on fixed return paths', () => {
    const s = defaultState('ua') // UA has a large default inflation σ → a clear gap
    const row = inflationVolatilityTornado(s)
    expect(row).not.toBeNull()
    expect(row!.retireIdx).toBe(Math.max(0, s.retireAge - s.currentAge))
    expect(row!.defaultSigma).toBeCloseTo(countryInflationVolatility(getCountry('ua')).sigma, 6)
    // More inflation volatility can only widen real downside, never improve it.
    expect(row!.lowSigmaP05).toBeGreaterThan(row!.highSigmaP05)
  })

  it('is deterministic for fixed inputs', () => {
    const s = defaultState('cz')
    const a = inflationVolatilityTornado(s)
    const b = inflationVolatilityTornado(s)
    expect(a).toEqual(b)
  })
})

function bandsAreFinite(mc: ReturnType<typeof runMonteCarlo>): boolean {
  return mc.bands.every(
    (b) =>
      Number.isFinite(b.p05) &&
      Number.isFinite(b.p25) &&
      Number.isFinite(b.p50) &&
      Number.isFinite(b.p75) &&
      Number.isFinite(b.p95),
  )
}

describe('runMonteCarlo — RNG seed robustness', () => {
  // Regression for the LCG seed bug: the seed was coerced with a signed `| 0`, so a large
  // starting balance could make it negative. JS `%` keeps the dividend's sign, so `rand()`
  // could return a negative number and `gauss()` would take `Math.log` of a non-positive
  // value → NaN propagating into every band. The fix coerces the seed to UNSIGNED (`>>> 0`).
  it.each([1e9, 5e9, 1e10, 5e10, 1e11, 1e12, 9.9e12])(
    'produces only finite bands for a very large starting balance (%d)',
    (balance) => {
      const s = defaultState('cz')
      // Park the whole (huge) balance in one product; this is what feeds `startingBalanceTotal`
      // into the seed, the term that used to overflow the signed coercion.
      for (const k of Object.keys(s.products)) s.products[k].initialBalance = 0
      s.products['stocks'].initialBalance = balance
      const mc = runMonteCarlo(s)
      expect(bandsAreFinite(mc)).toBe(true)
      expect(Number.isFinite(mc.successRate)).toBe(true)
      expect(Number.isFinite(mc.sd)).toBe(true)
      // A pre-fix negative seed produced NaN medians; post-fix the peak pot is a real number.
      expect(mc.bands[mc.yearsToRetire].p50).toBeGreaterThan(0)
    },
  )

  it('stays deterministic at a large balance that previously overflowed the seed', () => {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) s.products[k].initialBalance = 0
    s.products['stocks'].initialBalance = 1e12
    const a = runMonteCarlo(s)
    const b = runMonteCarlo(s)
    expect(a.bands[a.yearsToRetire].p50).toBe(b.bands[b.yearsToRetire].p50)
  })
})

describe('runMonteCarlo — currentAge === retireAge edge case (T3.8)', () => {
  // Retirement starts today: yearsToRetire === 0 and the engine drops straight into drawdown
  // (inDrawdown = ageNow > retireAge, true from year 1). Bands must still span to lifeExp with
  // finite, non-negative values.
  it('handles zero accumulation years with finite, non-negative bands to lifeExp', () => {
    const s = defaultState('cz')
    s.currentAge = 60
    s.retireAge = 60
    s.lifeExp = 80
    // Seed a pot so there is something to draw from (no contribution years to accumulate one).
    for (const k of Object.keys(s.products)) s.products[k].initialBalance = 0
    s.products['stocks'].initialBalance = 1_000_000
    const mc = runMonteCarlo(s)

    expect(mc.yearsToRetire).toBe(0)
    expect(mc.bands[0].age).toBe(s.currentAge)
    expect(mc.bands[mc.bands.length - 1].age).toBe(s.lifeExp)
    expect(bandsAreFinite(mc)).toBe(true)
    expect(mc.bands.every((b) => b.p05 >= 0)).toBe(true)
  })
})

describe('runMonteCarlo — accumulation balance floor (T3.1)', () => {
  // A product return worse than −100% (r_p < −1) would otherwise push a balance negative
  // during accumulation. Drawdown already clamps balances to ≥0; this locks in the matching
  // accumulation floor so a deep shock can't bias the lower percentile bands negative.
  it('floors accumulation balances at zero under a worse-than-−100% return', () => {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
      s.products[k].initialBalance = 0
    }
    // Park a large balance in a cash-like product (tiny σ, so r_p ≈ returnRate on every path
    // and year) and set the return below −100%. Pre-fix, year-1 balances go deeply negative;
    // post-fix every accumulation-phase band stays at the zero floor.
    s.products['deposits'].initialBalance = 1_000_000
    s.products['deposits'].returnRate = -1.5
    const mc = runMonteCarlo(s)
    for (let i = 0; i <= mc.yearsToRetire; i++) {
      expect(mc.bands[i].p05).toBeGreaterThanOrEqual(0)
      expect(mc.bands[i].p50).toBeGreaterThanOrEqual(0)
      expect(mc.bands[i].p95).toBeGreaterThanOrEqual(0)
    }
    expect(bandsAreFinite(mc)).toBe(true)
  })
})

describe('runMonteCarlo — risk is contribution-weighted, not balance-aware (Phase D gap)', () => {
  // Characterization (not aspiration): MC derives portfolio σ from the *contribution*-weighted
  // factor mix only (`contributionWeightedMix`). So a portfolio funded entirely by a large
  // starting balance — with no ongoing contributions — carries no equity risk in the σ readout,
  // regardless of where that balance sits. Making σ balance-aware is filed under Phase D; these
  // tests lock in today's behaviour so that change is a deliberate, visible diff.
  function balanceOnly(productKey: string, balance: number) {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
      s.products[k].initialBalance = 0
    }
    s.products[productKey].initialBalance = balance
    return s
  }

  it('zero-contribution σ collapses to cash regardless of where the balance sits', () => {
    const equityHeavy = runMonteCarlo(balanceOnly('stocks', 2_000_000))
    const cashHeavy = runMonteCarlo(balanceOnly('deposits', 2_000_000))
    // With no contributions the mix falls back to all-cash, so both report the cash σ (≈0.01) …
    expect(equityHeavy.sd).toBeCloseTo(0.01, 2)
    expect(cashHeavy.sd).toBeCloseTo(0.01, 2)
    // … and the equity allocation does NOT raise σ above the cash floor.
    expect(equityHeavy.sd).toBeCloseTo(cashHeavy.sd, 6)
    expect(equityHeavy.portfolioMix.cash).toBeCloseTo(1, 6)
    expect(cashHeavy.portfolioMix.cash).toBeCloseTo(1, 6)
  })

  it('contributions (not balances) are what move σ — the same equity pot funded by contributions is risky', () => {
    // Contrast: identical equity exposure, but funded by contributions instead of a starting
    // balance, IS reflected — confirming the weighting channel is contributions, not balances.
    const fromBalance = runMonteCarlo(balanceOnly('stocks', 2_000_000))
    const fromContrib = defaultState('cz')
    for (const k of Object.keys(fromContrib.products)) {
      fromContrib.products[k].monthly = k === 'stocks' ? 2000 : 0
      fromContrib.products[k].initialBalance = 0
    }
    const mcContrib = runMonteCarlo(fromContrib)
    expect(fromBalance.sd).toBeCloseTo(0.01, 2) // balance-funded equity → cash σ
    expect(mcContrib.sd).toBeCloseTo(0.17, 2) // contribution-funded equity → equity σ
    expect(mcContrib.sd).toBeGreaterThan(fromBalance.sd * 5)
  })
})

describe('cross-engine MC ↔ deterministic contribution parity (T3.7)', () => {
  // Both engines source contributions from the SAME calc helpers — the deterministic projection
  // via `annualInvestedForYear`, Monte Carlo via `annualInvestedPerProductWithScale` — so for the
  // same age and the same economic years they must inject the same money. These tests pin that
  // shared channel end-to-end: align the horizon, match the headline year-1 contribution, and (with
  // returns and inflation neutralised so the only thing filling the pot is contributions) show the
  // MC median portfolio at retirement lands on the deterministic accumulation total.

  it('both engines span the same ages and years (currentAge → lifeExp, same yearsToRetire)', () => {
    const s = defaultState('cz')
    const sim = calc.simulate(s)
    const mc = runMonteCarlo(s)
    // Same start, same end, same accumulation length.
    expect(sim.series[0].age).toBe(s.currentAge)
    expect(mc.bands[0].age).toBe(s.currentAge)
    expect(sim.series[sim.series.length - 1].age).toBe(s.lifeExp)
    expect(mc.bands[mc.bands.length - 1].age).toBe(s.lifeExp)
    expect(mc.yearsToRetire).toBe(s.retireAge - s.currentAge)
  })

  it('MC year-1 contribution equals the deterministic first-year invested amount', () => {
    const s = defaultState('cz')
    const mc = runMonteCarlo(s)
    // `annualContrib` is the display year-1 total; it must equal what the deterministic engine
    // invests in its first accumulation year, to the cent.
    expect(mc.annualContrib).toBeCloseTo(calc.annualInvestedForYear(s, 0), 6)
  })

  it('injects an identical year-by-year contribution stream in every accumulation year', () => {
    // The strongest parity claim and the one independent of any return/volatility modelling: for
    // the same economic year both engines put in the same money. We read the contribution the
    // DETERMINISTIC engine actually injected off its own output (`series[row].annualInvested`) and
    // compare it to the MC contribution source `annualInvestedPerProductWithScale`, summed across
    // products, fed the same path-independent scale. Inflation scaling is left ON so the indexed
    // ramp is exercised too; both engines index year `y` by `(1 + inflation)^y`.
    const s = defaultState('cz')
    expect(s.scaleContributionsWithInflation).toBe(true) // ramp path is the one under test
    const sim = calc.simulate(s)
    const accumRows = sim.series.filter((p) => p.phase === 'accumulation')
    expect(accumRows.length).toBe(s.retireAge - s.currentAge)

    accumRows.forEach((row, y) => {
      const scale = Math.pow(1 + s.inflation, y) // deterministic cumulative-inflation factor for year y
      const mcPerProduct = calc.annualInvestedPerProductWithScale(s, scale, y)
      const mcTotal = Object.values(mcPerProduct).reduce((a, b) => a + b, 0)
      // What the deterministic engine actually invested this row === what MC would inject.
      expect(row.annualInvested).toBeCloseTo(mcTotal, 6)
    })
  })
})

describe('computeSeed', () => {
  it('is a stable unsigned 32-bit integer for fixed inputs', () => {
    const seed = computeSeed(SEED_PARAMS)
    expect(seed).toBe(computeSeed(SEED_PARAMS)) // deterministic
    expect(Number.isInteger(seed)).toBe(true)
    expect(seed).toBeGreaterThanOrEqual(0)
    expect(seed).toBeLessThan(2 ** 32)
  })

  it('changes when a path-shaping input changes', () => {
    const base = computeSeed(SEED_PARAMS)
    expect(computeSeed({ ...SEED_PARAMS, retirementReturn: 0.05 })).not.toBe(base)
    expect(computeSeed({ ...SEED_PARAMS, withdrawalStrategy: 'taxEfficient' })).not.toBe(base)
    expect(computeSeed({ ...SEED_PARAMS, crisisEnabled: true })).not.toBe(base)
  })

  it('ignores inflation σ when isolateInflationSigma is set', () => {
    const a = computeSeed({ ...SEED_PARAMS, inflSigma: 0.02, isolateInflationSigma: true })
    const b = computeSeed({ ...SEED_PARAMS, inflSigma: 0.09, isolateInflationSigma: true })
    expect(a).toBe(b) // σ does not perturb the seed under isolation
    // …but it DOES without isolation.
    expect(computeSeed({ ...SEED_PARAMS, inflSigma: 0.02 })).not.toBe(
      computeSeed({ ...SEED_PARAMS, inflSigma: 0.09 }),
    )
  })
})

describe('makeRng', () => {
  it('reproduces the same uniform and normal streams for a given seed', () => {
    const a = makeRng(12345)
    const b = makeRng(12345)
    const seqA = Array.from({ length: 8 }, () => a.rand())
    const seqB = Array.from({ length: 8 }, () => b.rand())
    expect(seqA).toEqual(seqB)

    const gA = makeRng(777)
    const gB = makeRng(777)
    const normA = Array.from({ length: 8 }, () => gA.gauss())
    const normB = Array.from({ length: 8 }, () => gB.gauss())
    expect(normA).toEqual(normB)
  })

  it('produces uniforms in [0, 1) and finite normals', () => {
    const { rand, gauss } = makeRng(42)
    for (let i = 0; i < 1000; i++) {
      const u = rand()
      expect(u).toBeGreaterThanOrEqual(0)
      expect(u).toBeLessThan(1)
      expect(Number.isFinite(gauss())).toBe(true)
    }
  })

  it('caches the Box–Muller spare so consecutive draws differ', () => {
    // gauss() returns cos() then the cached sin() of the SAME (r, θ) pair — distinct values.
    const { gauss } = makeRng(99)
    const first = gauss()
    const second = gauss()
    expect(first).not.toBe(second)
  })

  it('different seeds give different streams', () => {
    expect(makeRng(1).rand()).not.toBe(makeRng(2).rand())
  })
})

describe('studentTScale — fat-tailed factor innovations (T1.12)', () => {
  it('produces unit-variance, heavy-tailed draws (excess kurtosis ≫ Gaussian)', () => {
    // A standardized univariate-t sample is z·scale. Seeded → fully deterministic.
    const { gauss } = makeRng(987654321)
    const N = 200000
    let sum = 0
    const xs = new Float64Array(N)
    for (let i = 0; i < N; i++) {
      const z = gauss()
      const x = z * studentTScale(gauss)
      xs[i] = x
      sum += x
    }
    const mean = sum / N
    let m2 = 0
    let m4 = 0
    for (let i = 0; i < N; i++) {
      const d = xs[i] - mean
      m2 += d * d
      m4 += d * d * d * d
    }
    const variance = m2 / N
    const excessKurtosis = m4 / N / (variance * variance) - 3
    // Standardisation cancels the t's dof/(dof−2) variance inflation → ~unit variance.
    expect(variance).toBeGreaterThan(0.9)
    expect(variance).toBeLessThan(1.1)
    // df=5 has theoretical excess kurtosis 6 (vs the Gaussian 0): clearly fat-tailed.
    expect(excessKurtosis).toBeGreaterThan(2)
  })

  it('consumes exactly FACTOR_T_DOF gauss draws per call (constant RNG cadence)', () => {
    let calls = 0
    const g = () => {
      calls++
      return 0.5
    }
    studentTScale(g)
    expect(calls).toBe(FACTOR_T_DOF)
  })

  it('stays finite when every chi-square draw is zero (guarded denominator)', () => {
    expect(Number.isFinite(studentTScale(() => 0))).toBe(true)
  })
})

describe('quantileSorted — type-7 interpolated percentile (T1.12)', () => {
  it('interpolates linearly between bracketing order statistics', () => {
    const a = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] // n=11 ⇒ (n−1)=10
    expect(quantileSorted(a, 0)).toBe(0)
    expect(quantileSorted(a, 1)).toBe(10)
    expect(quantileSorted(a, 0.5)).toBe(5)
    // h = 10·0.05 = 0.5 → halfway between col[0]=0 and col[1]=1.
    expect(quantileSorted(a, 0.05)).toBeCloseTo(0.5, 10)
    expect(quantileSorted(a, 0.95)).toBeCloseTo(9.5, 10)
  })

  it('handles single-element and empty arrays', () => {
    expect(quantileSorted([42], 0.05)).toBe(42)
    expect(quantileSorted([], 0.5)).toBe(0)
  })

  it('clamps p outside [0, 1] to the array bounds', () => {
    expect(quantileSorted([1, 2, 3], -1)).toBe(1)
    expect(quantileSorted([1, 2, 3], 2)).toBe(3)
  })
})
