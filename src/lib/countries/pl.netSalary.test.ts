import { describe, expect, it } from 'vitest'
import { pitMarginalRatePl, pl } from './pl'

const net = pl.netSalary

describe('PL employee netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(net(0)).toBe(0)
    expect(net(-500)).toBe(0)
  })

  it('charges ZUS + NFZ health + 12% PIT (less the monthly credit) at a typical wage', () => {
    // 10 000 PLN/mo:
    //   ZUS 13.71% = 1 371; NFZ 9% of (10 000 − 1 371) = 776.61
    //   taxable = 10 000 − 1 371 − 250 (cost) = 8 379
    //   PIT 12% = 1 005.48, less 300 credit = 705.48
    //   net = 10 000 − 1 371 − 776.61 − 705.48 = 7 146.91
    expect(net(10_000)).toBeCloseTo(7_146.91, 2)
  })

  it('applies the 32% rate above the 120 000 PLN/yr (10 000/mo taxable) ceiling', () => {
    // 20 000 PLN/mo:
    //   ZUS 2 742; NFZ 9% of (20 000 − 2 742) = 1 553.22
    //   taxable = 20 000 − 2 742 − 250 = 17 008
    //   PIT = 10 000×0.12 + 7 008×0.32 = 1 200 + 2 242.56 = 3 442.56, less 300 = 3 142.56
    //   net = 20 000 − 2 742 − 1 553.22 − 3 142.56 = 12 562.22
    expect(net(20_000)).toBeCloseTo(12_562.22, 2)
  })

  it('the monthly tax credit can zero out PIT at low wages', () => {
    // 3 000 PLN/mo: taxable = 3 000 − 411.3 − 250 = 2 338.7 → PIT 12% = 280.64 < 300 credit → 0
    //   net = 3 000 − 411.3 − 232.983 (NFZ) − 0 = 2 355.72
    expect(net(3_000)).toBeCloseTo(2_355.72, 2)
  })
})

describe('PL pitMarginalRatePl', () => {
  it('is 12% below the bracket ceiling and 32% above', () => {
    // taxBase = gross×(1 − ZUS) − 250; ceiling = 120 000/12 = 10 000/mo
    expect(pitMarginalRatePl(10_000)).toBe(0.12) // taxBase 8 379 ≤ 10 000
    expect(pitMarginalRatePl(20_000)).toBe(0.32) // taxBase 17 008 > 10 000
  })
})
