import { describe, expect, it } from 'vitest'
import { benefitGauges } from './benefitGauges'
import { defaultState } from './calc'

/** Zero out every CZ product so each scenario sets only the rows it cares about. */
function czZeroed() {
  const s = defaultState('cz')
  for (const k of Object.keys(s.products)) s.products[k].monthly = 0
  return s
}

describe('benefitGauges (CZ)', () => {
  it('exposes the shared deduction pool plus the DPS and savings subsidy gauges', () => {
    const rows = benefitGauges(czZeroed())
    const pool = rows.find((r) => r.kind === 'deduction')
    expect(pool).toBeDefined()
    expect(pool!.cap).toBe(48_000)

    const dps = rows.find((r) => r.id === 'subsidy:dps')
    expect(dps).toBeDefined()
    expect(dps!.kind).toBe('subsidy')
    expect(dps!.cap).toBe(340 * 12) // full DPS state bonus, annualised

    const savings = rows.find((r) => r.id === 'subsidy:savings')
    expect(savings).toBeDefined()
    expect(savings!.cap).toBe(1_000)
  })

  it('DPS band: 3 400 Kč/mo captures the full 340/mo bonus (100%); 1 700 captures none', () => {
    const full = czZeroed()
    full.products['dps'].monthly = 3_400
    const dpsFull = benefitGauges(full).find((r) => r.id === 'subsidy:dps')!
    expect(dpsFull.used).toBeCloseTo(340 * 12, 6)
    expect(dpsFull.fillPct).toBeCloseTo(100, 6)

    const floor = czZeroed()
    floor.products['dps'].monthly = 1_700 // at the band floor the 20% co-pay is on 0
    const dpsFloor = benefitGauges(floor).find((r) => r.id === 'subsidy:dps')!
    expect(dpsFloor.used).toBe(0)
    expect(dpsFloor.fillPct).toBe(0)
  })

  it('deduction pool fill tracks eligible contributions and reports a positive refund', () => {
    const s = czZeroed()
    // 1 000 Kč/mo into each of the three pool-eligible products = 36 000/yr, 75% of 48k.
    s.products['dip'].monthly = 1_000
    s.products['dps'].monthly = 1_000
    s.products['insurance'].monthly = 1_000
    const pool = benefitGauges(s).find((r) => r.kind === 'deduction')!
    expect(pool.used).toBeCloseTo(36_000, 6)
    expect(pool.fillPct).toBeCloseTo(75, 6)
    expect(pool.refundAnnual).toBeGreaterThan(0)
  })

  it('clamps fill to 100% when contributions exceed the cap', () => {
    const s = czZeroed()
    s.products['dip'].monthly = 10_000 // 120 000/yr, well over the 48k pool cap
    s.products['dps'].monthly = 10_000 // and over the DPS band
    const rows = benefitGauges(s)
    for (const r of rows.filter((x) => x.id !== 'subsidy:savings')) {
      expect(r.fillPct).toBeLessThanOrEqual(100)
    }
    expect(rows.find((r) => r.kind === 'deduction')!.fillPct).toBe(100)
    expect(rows.find((r) => r.id === 'subsidy:dps')!.fillPct).toBe(100)
  })
})
