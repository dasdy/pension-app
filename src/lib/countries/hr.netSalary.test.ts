import { describe, expect, it } from 'vitest'
import { hr } from './hr'

const net = hr.netSalary

describe('HR employee netSalary (2025 Zagreb schedule)', () => {
  it('returns 0 for zero gross', () => {
    expect(net(0)).toBe(0)
  })

  it('pension 20% applies before income tax', () => {
    // €2 000/mo: pension 400, base 1600, taxable 1600 − 600 = 1000
    // tax 1000×0.23 = 230 → net 1 370
    expect(net(2_000)).toBeCloseTo(1_370, 2)
  })

  it('stays in lower bracket up to €5 000/mo taxable', () => {
    // €6 000/mo: pension 1200, base 4800, taxable 4200 (≤ ceiling 5000)
    // tax 4200×0.23 = 966 → net 3 834
    expect(net(6_000)).toBeCloseTo(3_834, 2)
  })

  it('upper bracket (35%) kicks in past €5 000/mo taxable', () => {
    // €8 000/mo: pension 1600, base 6400, taxable 5800
    // tax 5000×0.23 + 800×0.35 = 1430 → net 4 970
    expect(net(8_000)).toBeCloseTo(4_970, 2)
  })

  it('zero net under the allowance', () => {
    // €700/mo: pension 140, base 560 < allowance 600 → no tax → net 560
    expect(net(700)).toBeCloseTo(560, 2)
  })
})
