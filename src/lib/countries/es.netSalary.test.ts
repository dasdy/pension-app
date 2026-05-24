import { describe, expect, it } from 'vitest'
import { es } from './es'

const net = es.netSalary
const reta = es.contractor!.modes.find((m) => m.key === 'reta')!.netSalary

describe('ES employee netSalary (state IRPF brackets)', () => {
  it('returns 0 for zero gross', () => {
    expect(net(0)).toBe(0)
  })

  it('applies SS, IRPF brackets and personal credit at €1 000/mo', () => {
    // SS 63.5; taxable 936.5 → IRPF 936.5×19% = 177.935; credit 463×19% = 87.97
    // tax = 89.965 → net = 846.535
    expect(net(1_000)).toBeCloseTo(846.54, 1)
  })

  it('crosses into the 30% bracket at default €2 400/mo gross', () => {
    // SS 152.4; taxable 2247.6; IRPF ≈ 521.4 − credit 87.97 ≈ 433.4 → net ≈ 1814.2
    expect(net(2_400)).toBeCloseTo(1_814.16, 0)
  })
})

describe('ES RETA autónomo netSalary', () => {
  it('exposes the reta contractor mode', () => {
    expect(es.contractor!.modes.map((m) => m.key)).toEqual(['reta'])
  })

  it('deducts banded cuota and 5% gastos before IRPF at €2 400/mo revenue', () => {
    // cuota 440 (2 330–2 760 band); expenses 120; taxable 1840 → net ≈ 1648.8
    expect(reta(2_400)).toBeCloseTo(1_648.85, 0)
  })

  it('uses the minimum cuota band below €670/mo revenue', () => {
    // cuota €230; taxable €245 after 5% gastos — personal credit wipes IRPF
    expect(reta(500)).toBeCloseTo(270, 0)
  })
})
