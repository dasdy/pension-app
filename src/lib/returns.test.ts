import { describe, expect, it } from 'vitest'
import { getCountry } from './countries'
import {
  blendNominalReturn,
  effectiveReturnRate,
  fxDriftForRow,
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
})
