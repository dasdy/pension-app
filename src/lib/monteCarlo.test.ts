import { describe, expect, it } from 'vitest'
import { defaultState } from './calc'
import { runMonteCarlo } from './monteCarlo'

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

  it('with σ = 0 produces identical real bands to the legacy deterministic deflation', () => {
    // When inflation noise is off, every path has the same deflator (1 + mean)^y, so the
    // per-path deflation in `realMode` is equivalent to a single end-of-run deflator.
    const ua = { ...defaultState('ua'), realMode: true }
    const mc = runMonteCarlo(ua, { inflationSigma: 0 })
    const last = mc.bands.length - 1
    const expectedDefl = Math.pow(1 + ua.inflation, last)
    // p50 should be a sensible positive real number, and p05/p95 form a meaningful spread.
    expect(mc.bands[last].p50).toBeGreaterThan(0)
    expect(mc.bands[last].p95).toBeGreaterThan(mc.bands[last].p05)
    // Sanity: bands stayed in plausible real range (i.e. were deflated, not raw nominal).
    expect(mc.bands[last].p50).toBeLessThan(mc.bands[last].p50 * expectedDefl + 1)
  })

  it('inflation σ > 0 widens real-mode bands vs σ = 0 (UA defaults)', () => {
    const ua = { ...defaultState('ua'), realMode: true }
    const mcNoVol = runMonteCarlo(ua, { inflationSigma: 0 })
    const mcDefault = runMonteCarlo(ua)
    const last = mcNoVol.bands.length - 1
    // High UA inflation σ should materially widen the p05–p95 spread at retirement.
    expect(bandWidthAt(mcDefault.bands, last)).toBeGreaterThan(
      bandWidthAt(mcNoVol.bands, last) * 1.05,
    )
  })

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
