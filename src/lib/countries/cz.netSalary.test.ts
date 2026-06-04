import { describe, expect, it } from 'vitest'
import { cz, pitMarginalRateCz } from './cz'

const net = cz.netSalary

describe('CZ employee netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(net(0)).toBe(0)
    expect(net(-500)).toBe(0)
  })

  it('charges social + health + 15% PIT (less the monthly credit) at a typical wage', () => {
    // 52 000 Kč/mo (CZ default salary):
    //   social 7.1% = 3 692, health 4.5% = 2 340
    //   PIT 15% of 52 000 = 7 800, less the 2 570 monthly credit = 5 230
    //   net = 52 000 − 3 692 − 2 340 − 5 230 = 40 738
    expect(net(52_000)).toBeCloseTo(40_738, 2)
  })

  it('applies the 23% rate above the 140 000 Kč/mo threshold', () => {
    // 200 000 Kč/mo:
    //   social 14 200, health 9 000
    //   PIT = 140 000×0.15 + 60 000×0.23 = 21 000 + 13 800 = 34 800, less 2 570 = 32 230
    //   net = 200 000 − 14 200 − 9 000 − 32 230 = 144 570
    expect(net(200_000)).toBeCloseTo(144_570, 2)
  })

  it('the monthly tax credit can zero out PIT at low wages', () => {
    // 10 000 Kč/mo: PIT 15% = 1 500 < 2 570 credit → PIT floored at 0
    //   net = 10 000 − 710 (social) − 450 (health) − 0 = 8 840
    expect(net(10_000)).toBeCloseTo(8_840, 2)
  })
})

describe('CZ pitMarginalRateCz', () => {
  it('is 15% up to the 140 000 Kč/mo threshold and 23% above', () => {
    expect(pitMarginalRateCz(52_000)).toBe(0.15)
    expect(pitMarginalRateCz(140_000)).toBe(0.15)
    expect(pitMarginalRateCz(200_000)).toBe(0.23)
  })
})
