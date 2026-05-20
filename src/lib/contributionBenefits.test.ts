import { describe, expect, it } from 'vitest'
import { findBestProductKey } from '../components/charts/chartOptions/findBestProduct'
import { calc, defaultState } from './calc'
import { getCountry } from './countries'
import { pitMarginalRateCz } from './countries/cz'
import { pitMarginalRateUk } from './countries/uk'
import {
  annualOutOfPocketPerProduct,
  productStateBonus,
  resolveYearBenefits,
} from './contributionBenefits'

describe('contributionBenefits (CZ)', () => {
  it('stavební subsidy from eligible deposits: 500/mo → 300/yr', () => {
    const country = getCountry('cz')
    expect(productStateBonus(country, 'savings', 500, 1)).toBeCloseTo(25, 5)
    expect(productStateBonus(country, 'savings', 500, 1) * 12).toBeCloseTo(300, 5)
  })

  it('stavební subsidy caps at 1000/yr for high monthly deposits', () => {
    const country = getCountry('cz')
    expect(productStateBonus(country, 'savings', 3000, 1) * 12).toBeCloseTo(1000, 5)
    expect(productStateBonus(country, 'savings', 10_000, 1) * 12).toBeCloseTo(1000, 5)
  })

  it('DPS state bonus flatlines above 340/mo', () => {
    const country = getCountry('cz')
    expect(productStateBonus(country, 'dps', 1600, 1)).toBe(0)
    expect(productStateBonus(country, 'dps', 2000, 1)).toBeGreaterThan(0)
    expect(productStateBonus(country, 'dps', 3400, 1)).toBeCloseTo(340, 5)
    expect(productStateBonus(country, 'dps', 5000, 1)).toBeCloseTo(340, 5)
  })

  it('shared 48k deduction pool allocates pro-rata and reinvests tax refund', () => {
    const s = defaultState('cz')
    s.products['dip'].monthly = 2000
    s.products['dps'].monthly = 2000
    s.products['insurance'].monthly = 2000
    const benefits = resolveYearBenefits(s, 0)
    if (!benefits?.pools[0]) throw new Error('expected CZ deduction pool')
    const totalDeductible = benefits.pools[0].used
    expect(totalDeductible).toBe(48_000)
    const totalRefundMonthly = Object.values(benefits.byProduct).reduce(
      (a, b) => a + b.taxRefundMonthly,
      0,
    )
    expect(totalRefundMonthly * 12).toBeCloseTo(48_000 * pitMarginalRateCz(s.salary), 0)
  })

  it('employer DPS match adds 3% of gross when enabled', () => {
    const s = defaultState('cz')
    s.employerMatches['dps'] = { enabled: true, pctOfGross: 0.03 }
    const b = resolveYearBenefits(s, 0)?.byProduct['dps']
    expect(b?.employerMatchMonthly).toBeCloseTo(s.salary * 0.03, 0)
  })

  it('tax deduction increases portfolio vs zero deductible products only', () => {
    const withDed = defaultState('cz')
    withDed.products['dip'].monthly = 4000
    withDed.products['stocks'].monthly = 0
    withDed.products['dps'].monthly = 0
    withDed.products['savings'].monthly = 0
    withDed.products['insurance'].monthly = 0
    withDed.products['deposits'].monthly = 0
    const noDed = defaultState('cz')
    noDed.products['dip'].monthly = 0
    noDed.products['stocks'].monthly = 4000
    const fvDed = calc.summary(withDed).fvByProduct['dip']
    const fvStocks = calc.summary(noDed).fvByProduct['stocks']
    expect(fvDed).toBeGreaterThan(
      calc.fvAnnuity(
        4000,
        noDed.products['stocks'].returnRate,
        withDed.retireAge - withDed.currentAge,
      ),
    )
    expect(fvDed).toBeGreaterThan(fvStocks * 0.95)
  })

  it('findBestProduct prefers DPS over stocks when subsidies dominate', () => {
    const s = defaultState('cz')
    s.products['dps'].monthly = 3000
    s.products['stocks'].monthly = 3000
    s.products['stocks'].returnRate = 0.04
    s.products['dps'].returnRate = 0.04
    s.employerMatches['dps'] = { enabled: true, pctOfGross: 0.05 }
    s.products['dip'].monthly = 0
    s.products['savings'].monthly = 0
    s.products['insurance'].monthly = 0
    s.products['deposits'].monthly = 0
    const summary = calc.summary(s)
    expect(findBestProductKey(s, summary)).toBe('dps')
    expect(annualOutOfPocketPerProduct(s, 0)['dps']).toBe(3000 * 12)
  })
})

describe('contributionBenefits (UA)', () => {
  it('NPF + НСЖ share the 50 400 ₴/yr deduction pool pro-rata at 18% PIT', () => {
    const s = defaultState('ua')
    s.products['npf'].monthly = 3_000
    s.products['insurance'].monthly = 1_000
    const benefits = resolveYearBenefits(s, 0)
    if (!benefits?.pools[0]) throw new Error('expected UA deduction pool')
    expect(benefits.pools[0].used).toBe(48_000) // both products combined < 50 400 cap → full deduction
    expect(benefits.pools[0].marginalRate).toBe(0.18)
    expect(benefits.pools[0].estimatedRefundAnnual).toBeCloseTo(48_000 * 0.18, 5)
    const npfDed = benefits.pools[0].byProduct['npf']?.deductibleAnnual ?? 0
    const insDed = benefits.pools[0].byProduct['insurance']?.deductibleAnnual ?? 0
    expect(npfDed).toBeCloseTo(36_000, 5)
    expect(insDed).toBeCloseTo(12_000, 5)
  })

  it('UA pool caps at 50 400 ₴/yr', () => {
    const s = defaultState('ua')
    s.products['npf'].monthly = 10_000
    s.products['insurance'].monthly = 0
    const benefits = resolveYearBenefits(s, 0)
    expect(benefits?.pools[0]?.used).toBe(50_400)
  })

  it('UA NPF employer match: off by default, can be toggled on', () => {
    const s = defaultState('ua')
    expect(s.employerMatches['npf']?.enabled).toBe(false)
    expect(resolveYearBenefits(s, 0)?.byProduct['npf']?.employerMatchMonthly).toBe(0)
    s.employerMatches['npf'] = { enabled: true, pctOfGross: 0.03 }
    s.products['npf'].monthly = 1_500
    const b = resolveYearBenefits(s, 0)?.byProduct['npf']
    expect(b?.employerMatchMonthly).toBeCloseTo(s.salary * 0.03, 0)
  })

  it('UA does not subsidise stocks or deposits', () => {
    const country = getCountry('ua')
    expect(productStateBonus(country, 'stocks', 5_000, 1, 0.18)).toBe(0)
    expect(productStateBonus(country, 'deposits', 5_000, 1, 0.18)).toBe(0)
    expect(productStateBonus(country, 'ovdp', 5_000, 1, 0.18)).toBe(0)
  })
})

describe('contributionBenefits (UK)', () => {
  it('UK marginal rate bands: 0 / 20 / 40 / 60 (PA taper) / 45', () => {
    expect(pitMarginalRateUk(800)).toBe(0)
    expect(pitMarginalRateUk(2_000)).toBe(0.2)
    expect(pitMarginalRateUk(6_000)).toBe(0.4)
    expect(pitMarginalRateUk(9_500)).toBe(0.6) // £114k/yr — PA taper zone
    expect(pitMarginalRateUk(12_000)).toBe(0.45)
  })

  it('LISA: 25% bonus on £200/mo → £50/mo', () => {
    const country = getCountry('uk')
    expect(productStateBonus(country, 'lisa', 200, 1, 0.2)).toBeCloseTo(50, 5)
  })

  it('LISA: bonus caps at £83.33/mo (£1 000/yr) for high deposits', () => {
    const country = getCountry('uk')
    expect(productStateBonus(country, 'lisa', 500, 1, 0.2) * 12).toBeCloseTo(1_000, 5)
    expect(productStateBonus(country, 'lisa', 1_000, 1, 0.2) * 12).toBeCloseTo(1_000, 5)
  })

  it('SIPP pensionRelief grosses up at marginal rate: basic 20% → +25% of net', () => {
    const country = getCountry('uk')
    // £80 net + relief should give £100 in pot → relief is £20 = 25% of net.
    expect(productStateBonus(country, 'sipp', 80, 1, 0.2)).toBeCloseTo(20, 5)
  })

  it('SIPP pensionRelief at higher rate 40% → +66.7% of net', () => {
    const country = getCountry('uk')
    // £60 net + £40 relief = £100 in pot.
    expect(productStateBonus(country, 'sipp', 60, 1, 0.4)).toBeCloseTo(40, 5)
  })

  it('SIPP pensionRelief at 0 marginal (below PA) → no relief', () => {
    const country = getCountry('uk')
    expect(productStateBonus(country, 'sipp', 500, 1, 0)).toBe(0)
  })

  it('SIPP relief capped at £60 000/yr annual allowance', () => {
    const country = getCountry('uk')
    // £6 000/mo × 12 = £72 000, capped to £60 000 → relief = 60000 × 0.2/0.8 = £15 000/yr
    expect(productStateBonus(country, 'sipp', 6_000, 1, 0.2) * 12).toBeCloseTo(15_000, 0)
  })

  it('workplace match: 3% of gross, capped at £400/mo, on by default', () => {
    const s = defaultState('uk')
    expect(s.employerMatches['workplace']?.enabled).toBe(true)
    expect(s.employerMatches['workplace']?.pctOfGross).toBe(0.03)
    const b = resolveYearBenefits(s, 0)?.byProduct['workplace']
    expect(b?.employerMatchMonthly).toBeCloseTo(s.salary * 0.03, 0)
    // High-salary case hits the cap.
    const sHigh = defaultState('uk')
    sHigh.salary = 20_000 // £240k/yr; 3% = £600 → capped at £400
    expect(resolveYearBenefits(sHigh, 0)?.byProduct['workplace']?.employerMatchMonthly).toBe(400)
  })

  it('UK contributions resolve via stateSubsidies, not legacy bonus', () => {
    const country = getCountry('uk')
    // ISA has no subsidy or legacy bonus → 0
    expect(productStateBonus(country, 'isa', 1_000, 1, 0.2)).toBe(0)
    // workplace is now an employerMatch, not a stateBonus → productStateBonus returns 0
    expect(productStateBonus(country, 'workplace', 200, 1, 0.2)).toBe(0)
  })

  it('UK SIPP gets gross-up in resolveYearBenefits using the resolved marginal rate', () => {
    const s = defaultState('uk')
    s.products['sipp'].monthly = 200
    // Default salary £3 120/mo lands in basic-rate band → 20% marginal → relief = 200 × 0.2/0.8 = 50
    const b = resolveYearBenefits(s, 0)?.byProduct['sipp']
    expect(b?.stateBonusMonthly).toBeCloseTo(50, 5)
    expect(b?.totalInPotMonthly).toBeCloseTo(250, 5)
  })
})
