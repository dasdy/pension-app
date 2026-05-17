import { describe, expect, it } from 'vitest'
import { nl } from './nl'

const net = nl.netSalary

describe('NL employee netSalary (2025 credits)', () => {
  it('returns 0 for zero gross', () => {
    expect(net(0)).toBe(0)
  })

  it('low earners pay zero tax — credits fully absorb the bracket-1 charge', () => {
    // €1 000/mo (12k/yr): bracket-1 tax 358.20 < heffingskorting + arbeidskorting
    expect(net(1_000)).toBe(1_000)
  })

  it('bracket 1 net with full credits at €3 000/mo (≈36k/yr)', () => {
    // tax 3000×0.3582 = 1074.60
    // ahk yearly = 3362 − (36000−28406)×0.06337 = 2880.80 → 240.07/mo
    // ak yearly = 5221.06 + (36000−26288)×0.02258 = 5440.36 → 453.36/mo
    // net = 3000 − max(0, 1074.60 − 693.43) ≈ 2 618.83
    expect(net(3_000)).toBeCloseTo(2_618.83, 0)
  })

  it('arbeidskorting tapers above €43k/yr', () => {
    // €5 000/mo (60k/yr): in bracket 2; arbeidskorting still positive
    // tax = 1147.71 + (5000−3203)×0.3748 = 1821.33
    // ahk yearly = max(0, 3362 − 31594×0.06337) = 1359.70 → 113.31/mo
    // ak yearly = 5600.02 − (60000−43071)×0.0651 = 4497.93 → 374.83/mo
    // net = 5000 − (1821.33 − 488.14) ≈ 3 666.81
    expect(net(5_000)).toBeCloseTo(3_666.81, 0)
  })

  it('above ~€129k/yr both credits are zero', () => {
    // €11 000/mo (132k/yr): heffingskorting + arbeidskorting both phased out.
    // tax = 1147.71 + 1198.62 + (11000−6401)×0.495 = 4622.83
    // net = 11000 − 4622.83 ≈ 6 377.17
    expect(net(11_000)).toBeCloseTo(6_377.17, 0)
  })
})

describe('NL ZZP netSalary', () => {
  const zzp = nl.contractor!.modes.find((m) => m.key === 'zzp')!

  it('returns 0 for zero revenue', () => {
    expect(zzp.netSalary(0)).toBe(0)
  })

  it('uses heffingskorting but not arbeidskorting', () => {
    // At €3 000/mo revenue ZZP should be lower than employee net
    // (no arbeidskorting) even with the MKB-vrijstelling and zelfstandigenaftrek.
    expect(zzp.netSalary(3_000)).toBeLessThan(net(3_000))
  })
})
