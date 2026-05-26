import { describe, expect, it } from 'vitest'
import { defaultState } from './calc'
import { getCountry } from './countries'
import { productSigmaFromMix, resolveFactorMix } from './factorModel'
import {
  blendNominalReturn,
  effectiveReturnRate,
  effectiveRetirementReturn,
  fxDriftForRow,
  geometricReturnRate,
  grossReturnRate,
} from './returns'
import type { ProductConfig } from './types'

function stocksRow(overrides: Partial<ProductConfig> = {}): ProductConfig {
  return {
    monthly: 3000,
    initialBalance: 0,
    returnRate: 0.08,
    returnModel: 'fxBlended',
    assetReturn: 0.07,
    fxDriftLinked: true,
    fxDrift: 0.08,
    taxRate: 0.23,
    feesAnnual: 0,
    note: '',
    ...overrides,
  }
}

describe('returns', () => {
  it('blendNominalReturn combines asset and FX multiplicatively', () => {
    expect(blendNominalReturn(0.07, 0.08)).toBeCloseTo(0.1556, 4)
  })

  it('effectiveReturnRate uses inflation when fxDriftLinked', () => {
    const def = getCountry('ua').products.find((p) => p.key === 'stocks')!
    const row = stocksRow({ fxDriftLinked: true })
    expect(effectiveReturnRate(row, def, 0.1)).toBeCloseTo(blendNominalReturn(0.07, 0.1), 6)
  })

  it('effectiveReturnRate uses custom fxDrift when unlinked', () => {
    const def = getCountry('ua').products.find((p) => p.key === 'stocks')!
    const row = stocksRow({ fxDriftLinked: false, fxDrift: 0.05 })
    expect(effectiveReturnRate(row, def, 0.1)).toBeCloseTo(blendNominalReturn(0.07, 0.05), 6)
    expect(fxDriftForRow(row, 0.1)).toBe(0.05)
  })

  it('effectiveReturnRate falls back to returnRate in simple mode', () => {
    const def = getCountry('ua').products.find((p) => p.key === 'stocks')!
    const row = stocksRow({ returnModel: 'simple', returnRate: 0.09 })
    expect(effectiveReturnRate(row, def, 0.08)).toBe(0.09)
  })

  it('effectiveReturnRate subtracts fees linearly from gross (simple mode)', () => {
    const def = getCountry('ua').products.find((p) => p.key === 'stocks')!
    const row = stocksRow({ returnModel: 'simple', returnRate: 0.07, feesAnnual: 0.015 })
    expect(grossReturnRate(row, def, 0.08)).toBeCloseTo(0.07, 6)
    expect(effectiveReturnRate(row, def, 0.08)).toBeCloseTo(0.055, 6)
  })

  it('effectiveReturnRate subtracts fees after FX blending', () => {
    const def = getCountry('ua').products.find((p) => p.key === 'stocks')!
    const row = stocksRow({ fxDriftLinked: false, fxDrift: 0.05, feesAnnual: 0.01 })
    const grossExpected = blendNominalReturn(0.07, 0.05)
    expect(grossReturnRate(row, def, 0.1)).toBeCloseTo(grossExpected, 6)
    expect(effectiveReturnRate(row, def, 0.1)).toBeCloseTo(grossExpected - 0.01, 6)
  })
})

describe('geometricReturnRate (variance drag)', () => {
  it('all-equity product subtracts ~σ_equity² / 2 from arithmetic mean', () => {
    // CZ `stocks` declares factorMix { equity: 1, bonds: 0, cash: 0 } → σ = FACTOR_SIGMAS.equity (0.17).
    // For 7% gross arithmetic, geometric ≈ 0.07 − 0.5 × 0.17² ≈ 0.05555.
    const def = getCountry('cz').products.find((p) => p.key === 'stocks')!
    const row = stocksRow({ returnModel: 'simple', returnRate: 0.07, feesAnnual: 0 })
    const sigma = productSigmaFromMix(resolveFactorMix(def))
    expect(geometricReturnRate(row, def, 0.024)).toBeCloseTo(0.07 - 0.5 * sigma * sigma, 8)
    expect(sigma).toBeCloseTo(0.17, 6)
  })

  it('all-cash product drag is essentially zero (σ ≈ 0.01)', () => {
    // CZ `deposits` declares factorMix { 0, 0, 1 } → σ = FACTOR_SIGMAS.cash (0.01) → drag = 5e-5.
    const def = getCountry('cz').products.find((p) => p.key === 'deposits')!
    const row = stocksRow({ returnModel: 'simple', returnRate: 0.025, feesAnnual: 0 })
    const arith = effectiveReturnRate(row, def, 0.024)
    const geo = geometricReturnRate(row, def, 0.024)
    expect(arith - geo).toBeCloseTo(0.00005, 6)
  })

  it('drag is applied AFTER fees (fees still subtract linearly from gross)', () => {
    // Equivalence: 1% TER + arithmetic mean μ should produce the same geometric as
    // 0% TER + arithmetic mean (μ − 0.01) — i.e. fees and drag commute.
    const def = getCountry('cz').products.find((p) => p.key === 'stocks')!
    const withFees = stocksRow({ returnModel: 'simple', returnRate: 0.07, feesAnnual: 0.01 })
    const noFees = stocksRow({ returnModel: 'simple', returnRate: 0.06, feesAnnual: 0 })
    expect(geometricReturnRate(withFees, def, 0.024)).toBeCloseTo(
      geometricReturnRate(noFees, def, 0.024),
      10,
    )
  })

  it('geometric always lies below or equal to arithmetic', () => {
    const country = getCountry('cz')
    const s = defaultState('cz')
    for (const p of country.products) {
      const row = s.products[p.key]
      const arith = effectiveReturnRate(row, p, s.inflation)
      const geo = geometricReturnRate(row, p, s.inflation)
      expect(geo).toBeLessThanOrEqual(arith)
    }
  })
})

describe('effectiveRetirementReturn', () => {
  it('with no fees, returns the user retirementReturn unchanged', () => {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) s.products[k].feesAnnual = 0
    s.retirementReturn = 0.03
    const balances = Object.fromEntries(Object.keys(s.products).map((k) => [k, 100_000]))
    expect(effectiveRetirementReturn(s, balances)).toBeCloseTo(0.03, 10)
  })

  it('weights fees by balance share', () => {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) s.products[k].feesAnnual = 0
    s.products['stocks'].feesAnnual = 0.005 // 0.5%
    s.products['dps'].feesAnnual = 0.02 // 2%
    s.retirementReturn = 0.04
    // 75% stocks (0.5% fee) + 25% dps (2% fee) → weighted fee = 0.875%
    const balances = Object.fromEntries(Object.keys(s.products).map((k) => [k, 0]))
    balances['stocks'] = 750_000
    balances['dps'] = 250_000
    expect(effectiveRetirementReturn(s, balances)).toBeCloseTo(0.04 - 0.00875, 8)
  })

  it('falls back to retirementReturn when no balance exists', () => {
    const s = defaultState('cz')
    s.retirementReturn = 0.035
    const balances = Object.fromEntries(Object.keys(s.products).map((k) => [k, 0]))
    expect(effectiveRetirementReturn(s, balances)).toBe(0.035)
  })
})
