import { describe, expect, it } from 'vitest'
import { UK_RETIREMENT_TAX_BRACKETS } from './countries/uk'
import { bracketRate, bracketTax, type TaxBracket } from './tax'

const SCHEDULE: readonly TaxBracket[] = [
  { ceiling: 10_000, rate: 0 },
  { ceiling: 30_000, rate: 0.2 },
  { ceiling: Infinity, rate: 0.5 },
]

describe('bracketTax', () => {
  it('is zero within the 0%-rate first band', () => {
    expect(bracketTax(8_000, SCHEDULE)).toBe(0)
    expect(bracketTax(10_000, SCHEDULE)).toBe(0)
  })

  it('taxes only income above each prior ceiling (progressive)', () => {
    // 20% on the 10k–30k band only.
    expect(bracketTax(20_000, SCHEDULE)).toBe((20_000 - 10_000) * 0.2)
    // Fill the 20% band, then 50% on the top band.
    expect(bracketTax(40_000, SCHEDULE)).toBe(20_000 * 0.2 + (40_000 - 30_000) * 0.5)
  })

  it('returns 0 for non-positive income', () => {
    expect(bracketTax(0, SCHEDULE)).toBe(0)
    expect(bracketTax(-5_000, SCHEDULE)).toBe(0)
  })
})

describe('bracketRate', () => {
  it('returns the marginal rate of the band the income lands in', () => {
    expect(bracketRate(5_000, SCHEDULE)).toBe(0)
    expect(bracketRate(20_000, SCHEDULE)).toBe(0.2)
    expect(bracketRate(100_000, SCHEDULE)).toBe(0.5)
  })
})

describe('UK retirement schedule', () => {
  it('charges basic-rate tax above the personal allowance', () => {
    // £30k income: 20% on (30 000 − 12 570).
    expect(bracketTax(30_000, UK_RETIREMENT_TAX_BRACKETS)).toBeCloseTo((30_000 - 12_570) * 0.2, 6)
  })

  it('fills the basic band then charges higher rate', () => {
    const expected = (50_270 - 12_570) * 0.2 + (60_000 - 50_270) * 0.4
    expect(bracketTax(60_000, UK_RETIREMENT_TAX_BRACKETS)).toBeCloseTo(expected, 6)
  })
})
