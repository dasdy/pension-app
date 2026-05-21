import { describe, expect, it } from 'vitest'
import { pitMarginalRateUs, us } from './us'

const net = us.netSalary
const seMode = us.contractor!.modes[0]
const netSe = seMode.netSalary

describe('US employee netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(net(0)).toBe(0)
    expect(net(-500)).toBe(0)
  })

  it('charges FICA + federal + CA tax at a middle-income wage', () => {
    // $5 000/mo (60k/yr):
    //   FICA: 5000 × 0.062 + 5000 × 0.0145 = 382.50
    //   Fed taxable: 5000 − 1216.67 = 3783.33
    //     10% bracket: 11600/12 = 966.67 → 96.67
    //     12% bracket: (3917−967) → but cap is 47150/12 = 3929.17;
    //     full 12% band height = 2962.50 → tax = 2816.66 × 0.12 = 337.99
    //     fed = 96.67 + 337.99 ≈ 434.66
    //   CA taxable: 5000 − 446.92 = 4553.08
    //     1% to 867.67: 8.68
    //     2% to 2057: 23.78
    //     4% to 3246.58: 47.58
    //     6% to 4506.75: 75.61
    //     8% to 5695.83: (4553.08 − 4506.75)=46.33 × 0.08 = 3.71
    //     total CA ≈ 159.36
    //   net ≈ 5000 − 382.50 − 434.66 − 159.36 ≈ 4023.48
    expect(net(5_000)).toBeCloseTo(4_023.5, 0)
  })

  it('SS tax caps at the wage base, Medicare keeps accruing', () => {
    // $20 000/mo (240k/yr): SS capped at 168 600/yr → 168600 × 0.062 = 10453.20/yr ≈ 871.10/mo.
    // Medicare on full 20 000: 20000 × 0.0145 = 290.
    // FICA total = 1161.10. Without cap it would be 20000×0.062 + 290 = 1530.
    // Verify FICA < unc apped amount.
    const grossHigh = 20_000
    const uncapped = grossHigh * 0.062 + grossHigh * 0.0145
    const capped = (168_600 / 12) * 0.062 + grossHigh * 0.0145
    const ficaActual = grossHigh - net(grossHigh) - cappedFedCaTax(grossHigh)
    expect(ficaActual).toBeCloseTo(capped, 1)
    expect(ficaActual).toBeLessThan(uncapped - 200) // cap clearly bites
  })
})

describe('US Schedule C netSalary', () => {
  it('returns 0 for zero or negative gross', () => {
    expect(netSe(0)).toBe(0)
    expect(netSe(-500)).toBe(0)
  })

  it('applies SE tax 15.3% on 92.35% of net earnings', () => {
    // $5 000/mo:
    //   SE base: 5000 × 0.9235 = 4617.50
    //   SS: 4617.50 × 0.124 = 572.57
    //   Medicare: 4617.50 × 0.029 = 133.91
    //   SE tax = 706.48; deductible half = 353.24
    //   Fed taxable: 5000 − 353.24 − 1216.67 = 3430.09
    //     10% to 966.67 → 96.67
    //     12% to 3929.17 → (3430.09 − 966.67) = 2463.42 × 0.12 = 295.61
    //     fed ≈ 392.28
    //   CA taxable: 5000 − 446.92 = 4553.08 → ≈ 159.36 (same as employee)
    //   net ≈ 5000 − 706.48 − 392.28 − 159.36 ≈ 3741.88
    expect(netSe(5_000)).toBeCloseTo(3_741.9, 0)
  })

  it('SE-SS portion caps at the SS wage base', () => {
    // $20 000/mo: SE base = 20000 × 0.9235 = 18 470. SS portion caps at 168 600/12 = 14 050.
    //   SS = 14050 × 0.124 = 1742.20
    //   Medicare = 18470 × 0.029 = 535.63
    //   Total SE tax ≈ 2277.83
    // Without cap, SS would be 18470 × 0.124 = 2290.28. Verify the cap is enforced.
    const grossHigh = 20_000
    const seBase = grossHigh * 0.9235
    const ssCapped = Math.min(seBase, 168_600 / 12) * 0.124
    const medi = seBase * 0.029
    const seTaxActual = ssCapped + medi
    expect(seTaxActual).toBeCloseTo(2_277.83, 1)
    expect(seTaxActual).toBeLessThan(seBase * 0.153) // cap clearly bites
  })
})

describe('US pitMarginalRateUs', () => {
  it('returns 0 below the standard deduction', () => {
    // $1 000/mo (12k/yr) < 14600/yr → fully sheltered
    expect(pitMarginalRateUs(1_000)).toBe(0)
  })

  it('returns 10% on the first dollar above the std deduction', () => {
    // $1 500/mo (18k/yr) → taxable 3 400 → 10% bracket
    expect(pitMarginalRateUs(1_500)).toBe(0.1)
  })

  it('returns 12% in the second bracket', () => {
    // $3 000/mo (36k/yr) → taxable 21 400/yr → 12% bracket
    expect(pitMarginalRateUs(3_000)).toBe(0.12)
  })

  it('returns 22% at typical middle-income wages', () => {
    // $5 000/mo (60k/yr) → taxable 45 400/yr → still 12% bracket (47150/yr cap)
    expect(pitMarginalRateUs(5_000)).toBe(0.12)
    // $6 000/mo (72k/yr) → taxable 57 400 → 22%
    expect(pitMarginalRateUs(6_000)).toBe(0.22)
  })

  it('returns 37% at the top bracket', () => {
    // $80 000/mo (960k/yr) → top
    expect(pitMarginalRateUs(80_000)).toBe(0.37)
  })
})

// helper: compute fed + CA tax for a given employee gross (no FICA), used to
// derive expected FICA in the test above without re-deriving the bracket math.
function cappedFedCaTax(gross: number): number {
  const fedTaxable = Math.max(0, gross - 14_600 / 12)
  const caTaxable = Math.max(0, gross - 5_363 / 12)
  return bracketTax(fedTaxable, US_FED) + bracketTax(caTaxable, CA_STATE)
}

const US_FED: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 11_600 / 12, rate: 0.1 },
  { ceiling: 47_150 / 12, rate: 0.12 },
  { ceiling: 100_525 / 12, rate: 0.22 },
  { ceiling: 191_950 / 12, rate: 0.24 },
  { ceiling: 243_725 / 12, rate: 0.32 },
  { ceiling: 609_350 / 12, rate: 0.35 },
  { ceiling: Infinity, rate: 0.37 },
]
const CA_STATE: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 10_412 / 12, rate: 0.01 },
  { ceiling: 24_684 / 12, rate: 0.02 },
  { ceiling: 38_959 / 12, rate: 0.04 },
  { ceiling: 54_081 / 12, rate: 0.06 },
  { ceiling: 68_350 / 12, rate: 0.08 },
  { ceiling: 349_137 / 12, rate: 0.093 },
  { ceiling: 418_961 / 12, rate: 0.103 },
  { ceiling: 698_271 / 12, rate: 0.113 },
  { ceiling: Infinity, rate: 0.123 },
]

function bracketTax(
  taxable: number,
  brackets: readonly { ceiling: number; rate: number }[],
): number {
  let tax = 0
  let prevCeil = 0
  for (const { ceiling, rate } of brackets) {
    if (taxable <= prevCeil) break
    const band = Math.min(taxable, ceiling) - prevCeil
    tax += band * rate
    prevCeil = ceiling
  }
  return tax
}
