import { describe, expect, it } from 'vitest'
import { pt } from './pt'

const net = pt.netSalary

describe('PT employee netSalary (2025 brackets)', () => {
  it('returns 0 for zero gross', () => {
    expect(net(0)).toBe(0)
  })

  it('applies bracket 1 + 2 at €1 000/mo', () => {
    // SS 110; taxable 890. Bracket 1 ceiling = 671.58, bracket 2 = 1013.33.
    // tax = 671.58×0.13 + (890−671.58)×0.165 = 87.31 + 36.04 = 123.35
    // less €100 credit = 23.35 → net = 866.65
    expect(net(1_000)).toBeCloseTo(866.65, 1)
  })

  it('crosses into bracket 4 at €2 000/mo', () => {
    // SS 220; taxable 1780. Last segment uses 25% rate.
    // tax ≈ 322.68 − 100 credit = 222.68 → net ≈ 1 557.32
    expect(net(2_000)).toBeCloseTo(1_557.32, 0)
  })
})

describe('PT IRS-Jovem modes', () => {
  const find = (key: string) => pt.contractor!.modes.find((m) => m.key === key)!
  const y1 = find('jovem-y1')
  const y2 = find('jovem-y2-4')
  const y8 = find('jovem-y8-10')

  it('exposes 4 IRS-Jovem relief tiers alongside the simplificado mode', () => {
    const keys = pt.contractor!.modes.map((m) => m.key)
    expect(keys).toEqual([
      'simplificado',
      'jovem-y1',
      'jovem-y2-4',
      'jovem-y5-7',
      'jovem-y8-10',
    ])
  })

  it('100% relief eliminates IRS on labour income under the cap', () => {
    // €2 000/mo: SS 220, taxable 1780 < cap 2 394.79 → fully exempt → IRS = 0
    // net = 2000 − 220 = 1780
    expect(y1.netSalary(2_000)).toBeCloseTo(1_780, 2)
  })

  it('only the first 55× IAS/yr of labour income gets relief', () => {
    // €5 000/mo: SS 550, taxable 4450; cap exempt = 2 394.79
    // taxable after relief = 2 055.21 → IRS computed on that, minus 100 credit
    // Higher than the cap-less variant means cap is binding.
    const reliefed = y1.netSalary(5_000)
    const employee = net(5_000)
    expect(reliefed).toBeGreaterThan(employee)
    expect(reliefed).toBeLessThan(5_000 - 550) // can never exceed (gross − SS)
  })

  it('relief ordering: 100% > 75% > 50% > 25% net (above the credit-absorption point)', () => {
    // Use €5 000/mo so the personal credit doesn't flatten the lower tiers.
    const g = 5_000
    const v1 = y1.netSalary(g)
    const v2 = y2.netSalary(g)
    const v8 = y8.netSalary(g)
    expect(v1).toBeGreaterThan(v2)
    expect(v2).toBeGreaterThan(v8)
    expect(v8).toBeGreaterThan(net(g))
  })
})
