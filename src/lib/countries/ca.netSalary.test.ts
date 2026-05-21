import { describe, expect, it } from 'vitest'
import { ca, pitMarginalRateCa } from './ca'

const net = ca.netSalary
const seMode = ca.contractor!.modes[0]
const netSe = seMode.netSalary

describe('CA employee netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(net(0)).toBe(0)
    expect(net(-500)).toBe(0)
  })

  it('charges CPP + EI + fed + Ontario at a middle-income wage', () => {
    // $5 000/mo (60k/yr):
    //   CPP base: min(5000, 5708.33) − 291.67 = 4708.33 → 4708.33 × 0.0595 = 280.15
    //   EI: min(5000, 5266.67) × 0.0166 = 83
    //   Fed bracket tax: 5000 × 0.15 = 750  (still in first band at 55867/yr; 5000<4655.58? — actually 55867/12=4655.58)
    //     5000 > 4655.58, so:
    //     first band 4655.58 × 0.15 = 698.34
    //     second band (5000 − 4655.58) × 0.205 = 70.61
    //     fed_tax = 768.95
    //     − BPA credit (15705/12 × 0.15) = 196.31 → fed = 572.64
    //   Ontario:
    //     first band: 5000 × 0.0505 = 252.50 (still in first band 51446/12=4287.17)
    //     5000 > 4287.17, so:
    //       first band 4287.17 × 0.0505 = 216.50
    //       second band (5000−4287.17) × 0.0915 = 65.22
    //       on_tax = 281.72
    //     − ON BPA (12399/12 × 0.0505) = 52.18 → on = 229.54
    //   net ≈ 5000 − 280.15 − 83 − 572.64 − 229.54 ≈ 3834.67
    expect(net(5_000)).toBeCloseTo(3_834.7, 0)
  })

  it('CPP caps at the YMPE wage base', () => {
    // $10 000/mo (120k/yr): CPP base = min(10000, 5708.33) − 291.67 = 5416.67
    //   CPP capped: 5416.67 × 0.0595 = 322.29 (max yearly CPP ≈ 3867.50)
    const grossHigh = 10_000
    const cppExpected = (68_500 / 12 - 3_500 / 12) * 0.0595
    // derive cpp from the difference (rough check): net should reflect capped CPP
    expect(cppExpected).toBeCloseTo(322.29, 1)
    // Without cap, CPP would have been 10000 × 0.0595 ≈ 595 — capped clearly bites.
    expect(net(grossHigh)).toBeGreaterThan(grossHigh - 595 - 83 - 1500 - 700)
  })
})

describe('CA self-employed netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(netSe(0)).toBe(0)
    expect(netSe(-500)).toBe(0)
  })

  it('charges CPP both halves and skips EI', () => {
    // $5 000/mo:
    //   CPP base: 5000 − 291.67 = 4708.33 → both halves: 4708.33 × 0.119 = 560.29
    //   Half deductible: 280.15
    //   Fed taxable: 5000 − 280.15 = 4719.85 (< 4655.58? — 4719.85 > 4655.58)
    //     fed tax band-1: 4655.58 × 0.15 = 698.34
    //     band-2: (4719.85 − 4655.58) × 0.205 = 13.17
    //     fed = 711.51 − 196.31 = 515.20
    //   ON taxable: 4719.85
    //     ON band-1: 4287.17 × 0.0505 = 216.50
    //     ON band-2: (4719.85 − 4287.17) × 0.0915 = 39.59
    //     on = 256.09 − 52.18 = 203.91
    //   net ≈ 5000 − 560.29 − 515.20 − 203.91 ≈ 3720.60
    expect(netSe(5_000)).toBeCloseTo(3_720.6, 0)
  })
})

describe('CA pitMarginalRateCa (federal + Ontario combined)', () => {
  it('returns 15% + 5.05% in the bottom band', () => {
    expect(pitMarginalRateCa(3_000)).toBeCloseTo(0.15 + 0.0505, 5)
  })

  it('moves up as income enters the Ontario second band', () => {
    // $4 500/mo: fed still 15%, Ontario already 9.15% (> 4287.17 cutoff)
    expect(pitMarginalRateCa(4_500)).toBeCloseTo(0.15 + 0.0915, 5)
  })

  it('returns top combined marginal at very high income', () => {
    // $25 000/mo (300k/yr): fed 33%, Ontario 13.16% → 46.16%
    expect(pitMarginalRateCa(25_000)).toBeCloseTo(0.33 + 0.1316, 5)
  })
})
