import { describe, expect, it } from 'vitest'
import { uk } from './uk'

const net = uk.netSalary

describe('UK employee netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(net(0)).toBe(0)
    expect(net(-500)).toBe(0)
  })

  it('returns the full amount inside the personal allowance', () => {
    // £1 000/mo < PA £1 047.50 → no tax or NI
    expect(net(1_000)).toBe(1_000)
  })

  it('applies basic-rate tax + NI on the basic band', () => {
    // £2 000/mo: (2000−1047.5)×0.20 tax = 190.50; ×0.08 NI = 76.20
    expect(net(2_000)).toBeCloseTo(1_733.30, 2)
  })

  it('applies higher-rate tax above the UEL with full PA', () => {
    // £5 000/mo (60k/yr, PA not yet tapered):
    //   tax 3141.5×0.20 + 811×0.40 = 952.70
    //   NI 3141.5×0.08 + 811×0.02 = 267.54
    //   net 5000 − 1220.24 = 3779.76
    expect(net(5_000)).toBeCloseTo(3_779.76, 2)
  })

  it('starts tapering the personal allowance above £100 000/yr', () => {
    // £9 000/mo (108k/yr): PA_yearly = 12570 − (108000−100000)/2 = 8570;
    // PA_monthly = 714.17. Tax (4189−714.17)×0.20 + (9000−4189)×0.40 = 2 619.37.
    // NI 3141.5×0.08 + (9000−4189)×0.02 = 347.54. Net 6 032.92.
    expect(net(9_000)).toBeCloseTo(6_033.09, 1)
  })

  it('applies the 45% additional rate with PA fully tapered above £125 140/yr', () => {
    // £12 000/mo (144k/yr): PA fully tapered → tax from £0.
    // 4189×0.20 + (10428.33−4189)×0.40 + (12000−10428.33)×0.45 = 4 040.78
    // NI 3141.5×0.08 + 7811×0.02 = 407.54. Net 7 551.68.
    expect(net(12_000)).toBeCloseTo(7_551.68, 1)
  })
})
