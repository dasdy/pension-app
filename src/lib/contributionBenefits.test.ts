import { describe, expect, it } from 'vitest'
import { findBestProductKey } from '../components/charts/chartOptions/findBestProduct'
import { calc, defaultState } from './calc'
import { getCountry } from './countries'
import { pitMarginalRateCz } from './countries/cz'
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
