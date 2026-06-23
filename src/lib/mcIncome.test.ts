import { describe, expect, it } from 'vitest'
import { mcIncomePercentiles } from './mcIncome'
import type { McBand } from './monteCarlo'
import type { PickedSummary } from './types'

function band(p: Partial<McBand> = {}): McBand {
  return {
    age: 65,
    p05: 500_000,
    p25: 750_000,
    p50: 1_000_000,
    p75: 1_300_000,
    p95: 1_800_000,
    ...p,
  }
}

function picked(p: Partial<PickedSummary> = {}): PickedSummary {
  return {
    portfolio: 1_000_000,
    afterTax: 3_000,
    state: 1_000,
    total: 4_000,
    fvByProduct: {},
    depletionAge: null,
    series: [],
    ...p,
  }
}

describe('mcIncomePercentiles', () => {
  it('scales the after-tax draw linearly with each percentile pot and adds the state pension', () => {
    const inc = mcIncomePercentiles(band(), picked())
    // At the median pot (= deterministic pot) income equals the deterministic total.
    expect(inc.p50).toBeCloseTo(4_000, 6)
    // p05 pot is half the deterministic pot ⇒ half the draw + the fixed state pension.
    expect(inc.p05).toBeCloseTo(3_000 * 0.5 + 1_000, 6)
    // p95 pot is 1.8× ⇒ 1.8× the draw + state pension.
    expect(inc.p95).toBeCloseTo(3_000 * 1.8 + 1_000, 6)
    expect(inc.fromInvestmentsMedian).toBeCloseTo(3_000, 6)
    expect(inc.deterministicTotal).toBe(4_000)
  })

  it('orders the percentiles p05 ≤ p25 ≤ p50 ≤ p75 ≤ p95', () => {
    const inc = mcIncomePercentiles(band(), picked())
    expect(inc.p05).toBeLessThanOrEqual(inc.p25)
    expect(inc.p25).toBeLessThanOrEqual(inc.p50)
    expect(inc.p50).toBeLessThanOrEqual(inc.p75)
    expect(inc.p75).toBeLessThanOrEqual(inc.p95)
  })

  it('keeps the state pension constant across every percentile', () => {
    const inc = mcIncomePercentiles(band(), picked())
    expect(inc.statePension).toBe(1_000)
    // The from-investments portion is income minus the constant floor.
    expect(inc.p05 - inc.statePension).toBeCloseTo((inc.p95 - inc.statePension) / 3.6, 6)
  })

  it('produces larger nominal figures than real (real = nominal deflated by one factor)', () => {
    const mult = 2.5
    const real = mcIncomePercentiles(band(), picked())
    const nominal = mcIncomePercentiles(
      band({
        p05: 500_000 * mult,
        p25: 750_000 * mult,
        p50: 1_000_000 * mult,
        p75: 1_300_000 * mult,
        p95: 1_800_000 * mult,
      }),
      picked({
        portfolio: 1_000_000 * mult,
        afterTax: 3_000 * mult,
        state: 1_000 * mult,
        total: 4_000 * mult,
      }),
    )
    // Ratios are scale-invariant, so each nominal percentile is exactly `mult` × the real one.
    expect(nominal.p05).toBeCloseTo(real.p05 * mult, 4)
    expect(nominal.p95).toBeCloseTo(real.p95 * mult, 4)
    expect(nominal.statePension).toBeCloseTo(real.statePension * mult, 4)
    expect(nominal.p50).toBeGreaterThan(real.p50)
  })

  it('falls back to the state-pension floor when the deterministic pot is empty', () => {
    const inc = mcIncomePercentiles(band(), picked({ portfolio: 0, afterTax: 0, total: 1_000 }))
    expect(inc.p05).toBe(1_000)
    expect(inc.p95).toBe(1_000)
    expect(inc.fromInvestmentsMedian).toBe(0)
    expect(inc.deterministicTotal).toBe(1_000)
  })
})
