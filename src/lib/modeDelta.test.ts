import { describe, expect, it } from 'vitest'
import { modeDelta } from './modeDelta'
import type { Summary } from './types'

/**
 * Build a Summary whose nominal figures are exactly `mult` × the real figures —
 * the real invariant of the engine (real = nominal deflated by one retirement
 * inflation factor). Only the fields `modeDelta` reads are meaningful; the rest
 * are zero-filled to satisfy the type.
 */
function summaryWithGap(
  mult: number,
  real: { portfolio?: number; total?: number; afterTax?: number; state?: number } = {},
): Summary {
  const portfolioReal = real.portfolio ?? 1_000_000
  const totalReal = real.total ?? 2_000
  const afterTaxReal = real.afterTax ?? 1_500
  const stateReal = real.state ?? 500
  return {
    yearsToRetire: 30,
    yearsInRetirement: 25,
    totalContribMonthly: 0,
    stateContribCum: 0,
    portfolioNom: portfolioReal * mult,
    monthlyGrossNom: 0,
    afterTaxNom: afterTaxReal * mult,
    stateNom: stateReal * mult,
    totalMonthlyNom: totalReal * mult,
    fvByProduct: {},
    portfolioReal,
    afterTaxReal,
    stateReal,
    totalMonthlyReal: totalReal,
    fvByProductReal: {},
    grossDrawsByProductNom: {},
    grossDrawsByProductReal: {},
    lifetimeFeesNom: 0,
    lifetimeFeesReal: 0,
    lifetimeWithdrawalTaxNom: 0,
    lifetimeWithdrawalTaxReal: 0,
    depletionAge: null,
    series: [],
  }
}

describe('modeDelta', () => {
  it('recovers the inflation multiplier from the portfolio pair', () => {
    const d = modeDelta(summaryWithGap(2))
    expect(d.inflationMult).toBeCloseTo(2, 9)
    expect(d.inflationGapPct).toBeCloseTo(100, 9)
    expect(d.yearsToRetire).toBe(30)
  })

  it('exposes one row per headline figure with the real/nominal pair', () => {
    const d = modeDelta(summaryWithGap(1.5, { portfolio: 800_000, total: 3_000 }))
    expect(d.rows.map((r) => r.key)).toEqual(['portfolio', 'total', 'afterTax', 'state'])
    const portfolio = d.rows.find((r) => r.key === 'portfolio')!
    expect(portfolio.real).toBe(800_000)
    expect(portfolio.nominal).toBeCloseTo(1_200_000, 6)
    // Every row scales by the same single inflation factor.
    for (const r of d.rows) expect(r.nominal / r.real).toBeCloseTo(1.5, 9)
  })

  it('reports no gap when there is nothing to inflate', () => {
    const empty = summaryWithGap(1, { portfolio: 0, total: 0, afterTax: 0, state: 0 })
    const d = modeDelta(empty)
    expect(d.inflationMult).toBe(1)
    expect(d.inflationGapPct).toBe(0)
  })

  it('falls back to the income pair when the pot is empty but income is positive', () => {
    const s = summaryWithGap(1.8, { portfolio: 0 })
    // portfolioReal is 0, so the multiplier comes from totalMonthly{Nom,Real}.
    const d = modeDelta(s)
    expect(d.inflationMult).toBeCloseTo(1.8, 9)
  })
})
