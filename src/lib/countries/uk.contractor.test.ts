import { describe, expect, it } from 'vitest'
import { uk } from './uk'

const soleTrader = uk.contractor!.modes.find((m) => m.key === 'sole-trader')!

describe('UK sole trader', () => {
  it('exposes a single sole-trader mode', () => {
    expect(uk.contractor!.modes).toHaveLength(1)
    expect(uk.contractor!.modes[0]!.key).toBe('sole-trader')
  })

  it('returns 0 for zero profit', () => {
    expect(soleTrader.netSalary(0)).toBe(0)
  })

  it('returns the full amount inside the personal allowance', () => {
    // 1000/mo < PA 1047.5 → no tax or NI
    expect(soleTrader.netSalary(1_000)).toBe(1_000)
  })

  it('taxes the basic band at 20% with Class 4 NI 6%', () => {
    // 2000/mo, taxable 952.5: tax 190.5, NI 57.15 → net 1752.35
    expect(soleTrader.netSalary(2_000)).toBeCloseTo(1_752.35, 2)
  })

  it('applies 40% income tax and 2% Class 4 above the UEL', () => {
    // 5000/mo (60k/yr). Basic band 3141.5 → tax 628.30 + NI 188.49
    // Higher band 811 → tax 324.40 + NI 16.22
    // Total tax 952.70, NI 204.71 → net 3842.59
    expect(soleTrader.netSalary(5_000)).toBeCloseTo(3_842.59, 2)
  })

  it('applies the 45% additional rate above £125 140/yr', () => {
    // 12000/mo (144k/yr). Crosses additional-rate threshold at 10 428.33/mo.
    // Basic 628.30 + higher 2495.73 + additional 707.25 = 3831.28 tax
    // NI: 3141.5 × 0.06 + 7811 × 0.02 = 188.49 + 156.22 = 344.71
    // Net 12000 - 3831.28 - 344.71 = 7824.01
    expect(soleTrader.netSalary(12_000)).toBeCloseTo(7_824.01, 2)
  })

  it('saves ~2pp of NI vs the employee path on the basic band', () => {
    // At 5000/mo, NI saving on basic band is 3141.5 × 0.02 = 62.83
    expect(soleTrader.netSalary(5_000) - uk.netSalary(5_000)).toBeCloseTo(62.83, 2)
  })
})
