import { describe, expect, it } from 'vitest'
import { findBestProductKey } from '../components/charts/chartOptions/findBestProduct'
import { calc, defaultState } from './calc'
import { getCountry } from './countries'
import { pitMarginalRateCa, rrspRoomAnnual } from './countries/ca'
import { pitMarginalRateCz } from './countries/cz'
import { pitMarginalRateDe } from './countries/de'
import { pitMarginalRateEs } from './countries/es'
import { pitMarginalRateHr } from './countries/hr'
import { jaarruimteAnnual, pitMarginalRateNl } from './countries/nl'
import { pitMarginalRatePl } from './countries/pl'
import { pitMarginalRatePt } from './countries/pt'
import { pitMarginalRateUk } from './countries/uk'
import { pitMarginalRateUs } from './countries/us'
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
    s.employerMatches['dps'] = { enabled: true, matchRate: 0.03 }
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
    // Isolate the deduction effect from the per-product fee defaults so the
    // comparison is purely about contribution-tax refunds.
    withDed.products['dip'].feesAnnual = 0
    noDed.products['stocks'].feesAnnual = 0
    const fvDed = calc.summary(withDed).fvByProduct['dip']
    const fvStocks = calc.summary(noDed).fvByProduct['stocks']
    // Future value of a 4 000 Kč/mo annuity at the stocks return for `years` months
    // (closed-form FV of an end-of-period monthly annuity).
    const years = withDed.retireAge - withDed.currentAge
    const rMonthly = noDed.products['stocks'].returnRate / 12
    const n = years * 12
    const annuityFv = 4000 * ((Math.pow(1 + rMonthly, n) - 1) / rMonthly)
    expect(fvDed).toBeGreaterThan(annuityFv)
    expect(fvDed).toBeGreaterThan(fvStocks * 0.95)
  })

  it('findBestProduct prefers DPS over stocks when subsidies dominate', () => {
    const s = defaultState('cz')
    s.products['dps'].monthly = 3000
    s.products['stocks'].monthly = 3000
    s.products['stocks'].returnRate = 0.04
    s.products['dps'].returnRate = 0.04
    s.employerMatches['dps'] = { enabled: true, matchRate: 0.05 }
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
    s.employerMatches['npf'] = { enabled: true, matchRate: 0.03 }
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
    expect(s.employerMatches['workplace']?.matchRate).toBe(0.03)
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

describe('contributionBenefits (PL)', () => {
  it('PL marginal rate: 12% in low band, 32% above', () => {
    expect(pitMarginalRatePl(5_000)).toBe(0.12)
    expect(pitMarginalRatePl(20_000)).toBe(0.32)
  })

  it('IKZE deduction pool caps at 10 407 zł/yr', () => {
    const s = defaultState('pl')
    s.products['ikze'].monthly = 2_000 // 24 000 zł/yr → above the cap
    const benefits = resolveYearBenefits(s, 0)
    if (!benefits?.pools[0]) throw new Error('expected PL IKZE pool')
    expect(benefits.pools[0].used).toBe(10_407)
    expect(benefits.pools[0].estimatedRefundAnnual).toBeCloseTo(
      10_407 * pitMarginalRatePl(s.salary),
      5,
    )
  })

  it('IKZE refund reinvested into the pot via taxRefundMonthly', () => {
    const s = defaultState('pl')
    s.products['ikze'].monthly = 500
    const b = resolveYearBenefits(s, 0)?.byProduct['ikze']
    // Annual own = 6 000 < 10 407 cap → full deduction
    const refundAnnual = 6_000 * pitMarginalRatePl(s.salary)
    expect((b?.taxRefundMonthly ?? 0) * 12).toBeCloseTo(refundAnnual, 5)
    expect(b?.totalInPotMonthly).toBeCloseTo(500 + refundAnnual / 12, 5)
  })

  it('PPK state bonus is a flat 240 zł/yr for any contribution', () => {
    const country = getCountry('pl')
    expect(productStateBonus(country, 'ppk', 100, 1, 0.12) * 12).toBeCloseTo(240, 5)
    expect(productStateBonus(country, 'ppk', 1_000, 1, 0.12) * 12).toBeCloseTo(240, 5)
  })

  it('PPK employer match: off by default, 1.5% of gross when toggled on', () => {
    const s = defaultState('pl')
    expect(s.employerMatches['ppk']?.enabled).toBe(false)
    expect(resolveYearBenefits(s, 0)?.byProduct['ppk']?.employerMatchMonthly).toBe(0)
    s.employerMatches['ppk'] = { enabled: true, matchRate: 0.015 }
    const b = resolveYearBenefits(s, 0)?.byProduct['ppk']
    expect(b?.employerMatchMonthly).toBeCloseTo(s.salary * 0.015, 0)
  })

  it('PL does not subsidise IKE or brokerage', () => {
    const country = getCountry('pl')
    expect(productStateBonus(country, 'ike', 500, 1, 0.12)).toBe(0)
    expect(productStateBonus(country, 'brokerage', 500, 1, 0.12)).toBe(0)
  })
})

describe('contributionBenefits (ES)', () => {
  it('ES marginal rate climbs through the IRPF brackets', () => {
    expect(pitMarginalRateEs(900)).toBe(0.19)
    expect(pitMarginalRateEs(1_500)).toBe(0.24)
    expect(pitMarginalRateEs(2_500)).toBe(0.3)
    expect(pitMarginalRateEs(4_500)).toBe(0.37)
    expect(pitMarginalRateEs(15_000)).toBe(0.45)
    expect(pitMarginalRateEs(50_000)).toBe(0.47)
  })

  it('Plan de pensiones cap is €1 500/yr (inflation-linked)', () => {
    const s = defaultState('es')
    s.products['planpensiones'].monthly = 300 // 3 600 €/yr → above the cap
    const benefits = resolveYearBenefits(s, 0)
    expect(benefits?.pools[0]?.used).toBe(1_500)
  })

  it('Plan de pensiones refund computed at IRPF marginal', () => {
    const s = defaultState('es')
    s.products['planpensiones'].monthly = 100 // 1 200 €/yr → within the cap
    const benefits = resolveYearBenefits(s, 0)
    const pool = benefits?.pools[0]
    expect(pool?.used).toBe(1_200)
    expect(pool?.marginalRate).toBe(pitMarginalRateEs(s.salary))
    expect(pool?.estimatedRefundAnnual).toBeCloseTo(1_200 * pitMarginalRateEs(s.salary), 5)
  })

  it('ES does not subsidise PIAS, fondos, or deposits', () => {
    const country = getCountry('es')
    expect(productStateBonus(country, 'pias', 500, 1, 0.24)).toBe(0)
    expect(productStateBonus(country, 'fondos', 500, 1, 0.24)).toBe(0)
    expect(productStateBonus(country, 'depositos', 500, 1, 0.24)).toBe(0)
  })

  it('Plan de empleo cap is €8 500/yr (inflation-linked)', () => {
    const s = defaultState('es')
    s.salary = 12_000 // high enough that the 30%-of-net global cap does not bind first
    s.products['planempleo'].monthly = 1_000 // 12 000 €/yr → above the cap
    const benefits = resolveYearBenefits(s, 0)
    const empleoPool = benefits?.pools.find((p) => p.poolId === 'es-plan-empleo')
    expect(empleoPool?.used).toBe(8_500)
  })

  it('Plan de pensiones and plan de empleo use separate deduction pools', () => {
    const s = defaultState('es')
    s.salary = 12_000
    s.products['planpensiones'].monthly = 125 // 1 500 €/yr
    s.products['planempleo'].monthly = 708.33 // ≈ 8 500 €/yr
    const benefits = resolveYearBenefits(s, 0)
    expect(benefits?.pools.find((p) => p.poolId === 'es-plan-individual')?.used).toBe(1_500)
    expect(benefits?.pools.find((p) => p.poolId === 'es-plan-empleo')?.used).toBeCloseTo(8_500, 0)
  })

  it('combined IRPF reduction is capped at €10 000/yr across both pools', () => {
    const s = defaultState('es')
    s.salary = 12_000
    s.products['planpensiones'].monthly = 125
    s.products['planempleo'].monthly = 708.33
    const benefits = resolveYearBenefits(s, 0)
    const totalUsed = benefits?.pools.reduce((a, p) => a + p.used, 0) ?? 0
    expect(totalUsed).toBeLessThanOrEqual(10_000)
    expect(totalUsed).toBeCloseTo(10_000, 0)
  })

  it('30% of net employment income caps total deductible when contributions are very high', () => {
    const s = defaultState('es')
    s.products['planpensiones'].monthly = 300
    s.products['planempleo'].monthly = 1_000
    const benefits = resolveYearBenefits(s, 0)
    const totalUsed = benefits?.pools.reduce((a, p) => a + p.used, 0) ?? 0
    const netAnnual = getCountry('es').netSalary(s.salary) * 12
    expect(totalUsed).toBeLessThanOrEqual(netAnnual * 0.3 + 1)
    expect(totalUsed).toBeLessThan(10_000)
  })
})

describe('contributionBenefits (NL)', () => {
  it('NL marginal rate: 35.82% / 37.48% / 49.5% across the three box-1 brackets', () => {
    expect(pitMarginalRateNl(1_500)).toBeCloseTo(0.3582, 5)
    expect(pitMarginalRateNl(5_000)).toBeCloseTo(0.3748, 5)
    expect(pitMarginalRateNl(10_000)).toBeCloseTo(0.495, 5)
  })

  it('jaarruimte: 13.3% × (gross − €17 545/yr), capped at €17 500/yr', () => {
    // Low salary: gross 24k/yr, base = 0.133 × (24_000 − 17_545) ≈ 858.5
    expect(jaarruimteAnnual({ grossMonthly: 2_000, state: defaultState('nl'), capScale: 1 })).toBe(
      0.133 * (24_000 - 17_545),
    )
    // Mid: gross 60k/yr, base = 0.133 × 42_455 ≈ 5 646
    expect(jaarruimteAnnual({ grossMonthly: 5_000, state: defaultState('nl'), capScale: 1 })).toBe(
      0.133 * (60_000 - 17_545),
    )
    // High: gross 150k/yr, base = 0.133 × 132_455 ≈ 17 617 → capped at 17 500
    expect(jaarruimteAnnual({ grossMonthly: 12_500, state: defaultState('nl'), capScale: 1 })).toBe(
      17_500,
    )
    // Below franchise → 0
    expect(jaarruimteAnnual({ grossMonthly: 1_000, state: defaultState('nl'), capScale: 1 })).toBe(
      0,
    )
  })

  it('lijfrente pool uses function-valued cap and reinvests refund at box-1 marginal', () => {
    const s = defaultState('nl')
    s.products['lijfrente'].monthly = 300 // 3 600/yr — within jaarruimte at the default salary
    const benefits = resolveYearBenefits(s, 0)
    const pool = benefits?.pools[0]
    const expectedCap = jaarruimteAnnual({ grossMonthly: s.salary, state: s, capScale: 1 })
    expect(pool?.annualCap).toBeCloseTo(expectedCap, 5)
    expect(pool?.used).toBe(3_600)
    expect(pool?.marginalRate).toBeCloseTo(pitMarginalRateNl(s.salary), 5)
  })

  it('workplace match: off by default, capped at €250/mo when on', () => {
    const s = defaultState('nl')
    expect(s.employerMatches['workplace']?.enabled).toBe(false)
    expect(resolveYearBenefits(s, 0)?.byProduct['workplace']?.employerMatchMonthly).toBe(0)
    s.employerMatches['workplace'] = { enabled: true, matchRate: 0.1 }
    // Default salary €4 450/mo × 10% = €445 → capped at €250
    expect(resolveYearBenefits(s, 0)?.byProduct['workplace']?.employerMatchMonthly).toBe(250)
  })

  it('NL does not subsidise Box-3 brokerage or deposits', () => {
    const country = getCountry('nl')
    expect(productStateBonus(country, 'brokerage', 500, 1, 0.37)).toBe(0)
    expect(productStateBonus(country, 'savings', 500, 1, 0.37)).toBe(0)
  })
})

describe('contributionBenefits (US)', () => {
  it('US federal marginal rate climbs through the brackets', () => {
    expect(pitMarginalRateUs(1_000)).toBe(0) // below std deduction
    expect(pitMarginalRateUs(1_500)).toBe(0.1)
    expect(pitMarginalRateUs(3_000)).toBe(0.12)
    expect(pitMarginalRateUs(6_000)).toBe(0.22)
    expect(pitMarginalRateUs(20_000)).toBe(0.32)
    expect(pitMarginalRateUs(80_000)).toBe(0.37)
  })

  it('401(k) deduction pool caps at $23 000/yr', () => {
    const s = defaultState('us')
    s.products['k401'].monthly = 3_000 // 36 000/yr → above the cap
    const benefits = resolveYearBenefits(s, 0)
    const pool = benefits?.pools.find((p) => p.poolId === 'us-401k')
    expect(pool?.used).toBe(23_000)
    expect(pool?.marginalRate).toBe(pitMarginalRateUs(s.salary))
  })

  it('Traditional IRA deduction pool caps at $7 000/yr separately from 401(k)', () => {
    const s = defaultState('us')
    s.products['traditionalira'].monthly = 1_000 // 12 000/yr → above the cap
    const benefits = resolveYearBenefits(s, 0)
    const pool = benefits?.pools.find((p) => p.poolId === 'us-ira')
    expect(pool?.used).toBe(7_000)
    // Both pools coexist independently
    expect(benefits?.pools).toHaveLength(2)
  })

  it('401(k) employer match: 5% of gross capped at $1 500/mo, on by default', () => {
    const s = defaultState('us')
    expect(s.employerMatches['k401']?.enabled).toBe(true)
    expect(s.employerMatches['k401']?.matchRate).toBe(0.05)
    const b = resolveYearBenefits(s, 0)?.byProduct['k401']
    expect(b?.employerMatchMonthly).toBeCloseTo(s.salary * 0.05, 1)
    // High-salary case hits the cap
    const sHigh = defaultState('us')
    sHigh.salary = 40_000 // 5% = $2 000 → capped at $1 500
    expect(resolveYearBenefits(sHigh, 0)?.byProduct['k401']?.employerMatchMonthly).toBe(1_500)
  })

  it('US does not subsidise Roth IRA, brokerage, HYSA, or treasuries', () => {
    const country = getCountry('us')
    expect(productStateBonus(country, 'rothira', 500, 1, 0.22)).toBe(0)
    expect(productStateBonus(country, 'brokerage', 500, 1, 0.22)).toBe(0)
    expect(productStateBonus(country, 'hysa', 500, 1, 0.22)).toBe(0)
    expect(productStateBonus(country, 'treasuries', 500, 1, 0.22)).toBe(0)
  })
})

describe('contributionBenefits (CA)', () => {
  it('CA marginal rate is federal + Ontario combined', () => {
    expect(pitMarginalRateCa(3_000)).toBeCloseTo(0.15 + 0.0505, 5)
    expect(pitMarginalRateCa(25_000)).toBeCloseTo(0.33 + 0.1316, 5)
  })

  it('RRSP room = 18% × gross annual, capped at $31 560/yr', () => {
    const s = defaultState('ca')
    // Low salary: 36k/yr × 0.18 = 6 480 — below the cap
    expect(rrspRoomAnnual({ grossMonthly: 3_000, state: s, capScale: 1 })).toBeCloseTo(6_480, 5)
    // Mid: 66.6k/yr × 0.18 = 11 988 — still below the cap
    expect(rrspRoomAnnual({ grossMonthly: 5_550, state: s, capScale: 1 })).toBeCloseTo(11_988, 5)
    // High: 200k/yr × 0.18 = 36 000 → capped at 31 560
    expect(rrspRoomAnnual({ grossMonthly: 16_667, state: s, capScale: 1 })).toBe(31_560)
  })

  it('RRSP cap scales with inflation via capScale', () => {
    const s = defaultState('ca')
    // 200k/yr × 0.18 = 36 000 — above the cap. cap×1.05 = 33 138.
    expect(rrspRoomAnnual({ grossMonthly: 16_667, state: s, capScale: 1.05 })).toBeCloseTo(
      31_560 * 1.05,
      5,
    )
  })

  it('RRSP pool refund uses CA combined marginal and reinvests into the pot', () => {
    const s = defaultState('ca')
    s.products['rrsp'].monthly = 500 // 6 000/yr — within room at default salary
    const benefits = resolveYearBenefits(s, 0)
    const pool = benefits?.pools.find((p) => p.poolId === 'ca-rrsp')
    expect(pool?.used).toBe(6_000)
    expect(pool?.marginalRate).toBeCloseTo(pitMarginalRateCa(s.salary), 5)
    const b = benefits?.byProduct['rrsp']
    const expectedRefundMo = (6_000 * pitMarginalRateCa(s.salary)) / 12
    expect(b?.taxRefundMonthly).toBeCloseTo(expectedRefundMo, 5)
  })

  it('workplace match: 5% of gross capped at $250/mo, on by default', () => {
    const s = defaultState('ca')
    expect(s.employerMatches['workplace']?.enabled).toBe(true)
    expect(s.employerMatches['workplace']?.matchRate).toBe(0.05)
    const b = resolveYearBenefits(s, 0)?.byProduct['workplace']
    // Default salary $5 550 × 5% = $277.50 → capped at $250
    expect(b?.employerMatchMonthly).toBe(250)
  })

  it('CA does not subsidise TFSA, brokerage, HISA, or bonds', () => {
    const country = getCountry('ca')
    expect(productStateBonus(country, 'tfsa', 500, 1, 0.3)).toBe(0)
    expect(productStateBonus(country, 'brokerage', 500, 1, 0.3)).toBe(0)
    expect(productStateBonus(country, 'hisa', 500, 1, 0.3)).toBe(0)
    expect(productStateBonus(country, 'bonds', 500, 1, 0.3)).toBe(0)
  })
})

describe('contributionBenefits (HR)', () => {
  it('HR marginal rate: 23% in the low band, 35% above', () => {
    // €1 000/mo gross → taxable = 1000·0.8 − 600 = 200 → 23%
    expect(pitMarginalRateHr(1_000)).toBe(0.23)
    // €10 000/mo gross → taxable = 10000·0.8 − 600 = 7400 > 5000 → 35%
    expect(pitMarginalRateHr(10_000)).toBe(0.35)
    // Below taxable threshold → 0
    expect(pitMarginalRateHr(500)).toBe(0)
  })

  it('3rd-pillar bonus: 15% on contributions up to €663/yr (≈ €8.30/mo cap)', () => {
    const country = getCountry('hr')
    // €40/mo → €480/yr < €663 cap → bonus = 480·0.15 = €72/yr = €6/mo
    expect(productStateBonus(country, 'pillar3', 40, 1) * 12).toBeCloseTo(72, 5)
    // €100/mo → €1 200/yr > €663 → bonus capped at €99.54/yr
    expect(productStateBonus(country, 'pillar3', 100, 1) * 12).toBeCloseTo(99.54, 5)
    expect(productStateBonus(country, 'pillar3', 1_000, 1) * 12).toBeCloseTo(99.54, 5)
  })

  it('HR pillar3 bonus is resolved via stateSubsidies (legacy `bonus()` removed)', () => {
    const s = defaultState('hr')
    s.products['pillar3'].monthly = 80
    const b = resolveYearBenefits(s, 0)?.byProduct['pillar3']
    // 80·12 = 960 > 663 cap → €99.54/yr → €8.295/mo
    expect(b?.stateBonusMonthly).toBeCloseTo(8.295, 3)
  })

  it('HR does not subsidise UCITS, brokerage, life insurance, deposits, or bonds', () => {
    const country = getCountry('hr')
    for (const k of ['fond', 'brokerage', 'lifeinsurance', 'deposits', 'bonds']) {
      expect(productStateBonus(country, k, 500, 1, 0.23)).toBe(0)
    }
  })
})

describe('contributionBenefits (DE)', () => {
  it('DE marginal rate climbs through ESt brackets + Soli at the top', () => {
    // Below the Grundfreibetrag effectively → 0
    expect(pitMarginalRateDe(500)).toBeCloseTo(0, 5)
    // Mid-bracket linear-progressive zone → between ~24% and ~42%
    const midSlope = pitMarginalRateDe(4_800)
    expect(midSlope).toBeGreaterThan(0.2)
    expect(midSlope).toBeLessThan(0.45)
    // Top bracket flat 42%, plus Soli kicks in well before — combined ~44.31%
    const highSlope = pitMarginalRateDe(15_000)
    expect(highSlope).toBeCloseTo(0.42 * (1 + 0.055), 3)
    // Reichensteuersatz 45% × Soli
    expect(pitMarginalRateDe(30_000)).toBeCloseTo(0.45 * (1 + 0.055), 3)
  })

  it('Riester Grundzulage: €175/yr when contributions ≥ €175/yr', () => {
    const country = getCountry('de')
    expect(productStateBonus(country, 'riester', 50, 1, 0.3) * 12).toBeCloseTo(175, 5)
    expect(productStateBonus(country, 'riester', 1_000, 1, 0.3) * 12).toBeCloseTo(175, 5)
    // Tiny contribution: €5/mo → €60/yr < €175 → proportional bonus = €60
    expect(productStateBonus(country, 'riester', 5, 1, 0.3) * 12).toBeCloseTo(60, 5)
  })

  it('bAV employer top-up: 15% of employee contribution (on by default)', () => {
    const s = defaultState('de')
    expect(s.employerMatches['bav']?.enabled).toBe(true)
    expect(s.employerMatches['bav']?.matchRate).toBe(0.15)
    s.products['bav'].monthly = 200
    const b = resolveYearBenefits(s, 0)?.byProduct['bav']
    expect(b?.employerMatchMonthly).toBeCloseTo(200 * 0.15, 5)
  })

  it('bAV pool caps at 4% of BBG-West (€3 864/yr) and refunds at marginal rate', () => {
    const s = defaultState('de')
    s.products['bav'].monthly = 500 // €6 000/yr — above the €3 864 pool cap
    const benefits = resolveYearBenefits(s, 0)
    const bavPool = benefits?.pools.find((p) => p.poolId === 'de-bav-4pct-bbg')
    expect(bavPool?.annualCap).toBeCloseTo(3_864, 5)
    expect(bavPool?.used).toBeCloseTo(3_864, 5)
    expect(bavPool?.marginalRate).toBeCloseTo(pitMarginalRateDe(s.salary), 5)
  })

  it('Riester pool caps at €2 100/yr and stacks with Grundzulage', () => {
    const s = defaultState('de')
    s.products['riester'].monthly = 300 // €3 600/yr — above pool cap
    const benefits = resolveYearBenefits(s, 0)
    const riesterPool = benefits?.pools.find((p) => p.poolId === 'de-riester-sonderausgaben')
    expect(riesterPool?.used).toBeCloseTo(2_100, 5)
    const row = benefits?.byProduct['riester']
    // Grundzulage = €175/yr = €14.58/mo, plus refund from the pool.
    expect((row?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(175, 1)
    expect((row?.taxRefundMonthly ?? 0) * 12).toBeCloseTo(2_100 * pitMarginalRateDe(s.salary), 1)
  })

  it('Rürup pool caps at €29 344/yr and applies marginal-rate refund', () => {
    const s = defaultState('de')
    s.products['ruerup'].monthly = 3_000 // €36 000/yr — above the cap
    const ruerup = resolveYearBenefits(s, 0)?.pools.find(
      (p) => p.poolId === 'de-ruerup-sonderausgaben',
    )
    expect(ruerup?.used).toBeCloseTo(29_344, 5)
    expect(ruerup?.estimatedRefundAnnual).toBeCloseTo(29_344 * pitMarginalRateDe(s.salary), 1)
  })

  it('DE does not subsidise brokerage, deposits, or bunds', () => {
    const country = getCountry('de')
    for (const k of ['brokerage', 'tagesgeld', 'bundesanleihen']) {
      expect(productStateBonus(country, k, 500, 1, 0.3)).toBe(0)
    }
  })
})

describe('contributionBenefits (PT)', () => {
  it('PT marginal rate climbs through the IRS brackets', () => {
    // Low salary lands in band 1 (13%) post-SS
    expect(pitMarginalRatePt(600)).toBe(0.13)
    // €2 000/mo gross → taxable ≈ 1 780/mo → in band 4 (25%)
    expect(pitMarginalRatePt(2_000)).toBe(0.25)
    // Very high → top band 48%
    expect(pitMarginalRatePt(10_000)).toBe(0.48)
  })

  it('PPR + PPR-Seguros + fundo de pensões share the €400/yr IRS credit cap', () => {
    const s = defaultState('pt')
    s.products['ppr'].monthly = 200
    s.products['pprseguros'].monthly = 0
    s.products['fundopensao'].monthly = 0
    let b = resolveYearBenefits(s, 0)?.byProduct
    // €200/mo × 12 = €2 400 > €2 000 eligible cap → full €400/yr credit on PPR alone
    expect((b?.['ppr']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(400, 5)
    expect(b?.['pprseguros']?.stateBonusMonthly ?? 0).toBe(0)

    // Equal split: each gets €200/yr credit
    s.products['ppr'].monthly = 100
    s.products['pprseguros'].monthly = 100
    b = resolveYearBenefits(s, 0)?.byProduct
    expect((b?.['ppr']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(200, 5)
    expect((b?.['pprseguros']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(200, 5)

    s.products['fundopensao'].monthly = 100
    b = resolveYearBenefits(s, 0)?.byProduct
    // €1 200/yr each × 3 → €3 600/yr combined; credit capped at €400/yr, split three ways
    expect((b?.['ppr']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(400 / 3, 5)
    expect((b?.['pprseguros']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(400 / 3, 5)
    expect((b?.['fundopensao']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(400 / 3, 5)
  })

  it('PT PPR credit applies 20% to combined contributions when under the cap', () => {
    const s = defaultState('pt')
    s.products['ppr'].monthly = 50 // €600/yr
    s.products['pprseguros'].monthly = 50 // €600/yr → €1 200/yr combined < €2 000 cap
    const b = resolveYearBenefits(s, 0)?.byProduct
    // Total credit = 1200 × 0.20 = €240; split 50/50 → €120 each
    expect((b?.['ppr']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(120, 5)
    expect((b?.['pprseguros']?.stateBonusMonthly ?? 0) * 12).toBeCloseTo(120, 5)
  })

  it('PT shared subsidies are not exposed via productStateBonus (returns 0)', () => {
    const country = getCountry('pt')
    // Shared subsidy → productStateBonus deliberately skips it; use resolveYearBenefits instead.
    expect(productStateBonus(country, 'ppr', 200, 1, 0.25)).toBe(0)
    expect(productStateBonus(country, 'pprseguros', 200, 1, 0.25)).toBe(0)
  })

  it('PT does not subsidise brokerage, certificados, deposits, or life insurance', () => {
    const country = getCountry('pt')
    for (const k of ['brokerage', 'certificados', 'deposits', 'lifeinsurance']) {
      expect(productStateBonus(country, k, 500, 1, 0.25)).toBe(0)
    }
  })

  it('PT fundo de pensões employer match is optional', () => {
    const s = defaultState('pt')
    expect(s.employerMatches['fundopensao']?.enabled).toBe(false)
    s.employerMatches['fundopensao'] = { enabled: true, matchRate: 0.05 }
    s.products['fundopensao'].monthly = 200
    const b = resolveYearBenefits(s, 0)?.byProduct['fundopensao']
    expect(b?.employerMatchMonthly).toBeCloseTo(s.salary * 0.05, 0)
  })
})
