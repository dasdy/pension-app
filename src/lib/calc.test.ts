import { describe, expect, it } from 'vitest'
import {
  afterTaxMonthlyFromPlannedReal,
  calc,
  defaultState,
  statePensionMonthlyNominalAtRetire,
  statePensionMonthlyReal,
  withdrawalGroups,
} from './calc'
import { productStateBonus } from './contributionBenefits'
import { COUNTRIES, getCountry } from './countries'
import { productSigmaFromMix, resolveFactorMix } from './factorModel'
import { cumulativeInflationFactor } from './inflation'

describe('calc', () => {
  it('computes net salary for typical CZ gross', () => {
    const s = defaultState('cz')
    const net = calc.netSalary(s, 52_000)
    expect(net).toBeGreaterThan(35_000)
    expect(net).toBeLessThan(52_000)
  })

  it('returns zero net for zero gross', () => {
    const s = defaultState('cz')
    expect(calc.netSalary(s, 0)).toBe(0)
  })

  it('UK netSalary returns less than gross at typical UK gross', () => {
    const s = defaultState('uk')
    const net = calc.netSalary(s, 3_120)
    expect(net).toBeGreaterThan(2_000)
    expect(net).toBeLessThan(3_120)
  })

  it('spendTargetMonthly: lean uses necessary expenses, lifestyle uses net minus contributions', () => {
    const s = defaultState('cz')
    const lean = calc.spendTargetMonthly({ ...s, fiTargetMode: 'lean' })
    expect(lean).toBe(s.necessaryExpenses)

    const lifestyle = calc.spendTargetMonthly({ ...s, fiTargetMode: 'lifestyle' })
    const net = calc.netSalary(s, s.salary)
    expect(lifestyle).toBeCloseTo(net - calc.totalMonthlyContrib(s), 6)
    // Take-home spend exceeds the necessities floor when there's discretionary room.
    expect(lifestyle).toBeGreaterThan(lean)
  })

  it('spendTargetMonthly: lifestyle never goes negative when contributions exceed net', () => {
    const s = defaultState('cz')
    const products = Object.fromEntries(
      Object.entries(s.products).map(([k, p]) => [k, { ...p, monthly: 1_000_000 }]),
    ) as typeof s.products
    expect(calc.spendTargetMonthly({ ...s, fiTargetMode: 'lifestyle', products })).toBe(0)
  })

  it('CZ DPS bonus applies above 1700 only', () => {
    const country = getCountry('cz')
    expect(productStateBonus(country, 'dps', 1600, 1)).toBe(0)
    expect(productStateBonus(country, 'dps', 1700, 1)).toBe(0)
    expect(productStateBonus(country, 'dps', 2000, 1)).toBeGreaterThan(0)
    expect(productStateBonus(country, 'dps', 2000, 1)).toBeLessThanOrEqual(340)
  })

  it('CZ stavební spoření bonus is capped by annual eligible deposit', () => {
    const country = getCountry('cz')
    expect(productStateBonus(country, 'savings', 1000, 1)).toBeCloseTo(50, 5)
    expect(productStateBonus(country, 'savings', 2000, 1) * 12).toBeCloseTo(1000, 5)
  })

  it('UK LISA bonus is 25% capped', () => {
    const country = getCountry('uk')
    expect(productStateBonus(country, 'lisa', 200, 1)).toBeCloseTo(50, 5)
    expect(productStateBonus(country, 'lisa', 500, 1) * 12).toBeCloseTo(1_000, 2)
  })

  it('setInvestmentRate applies default mix when zero', () => {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
    }
    calc.setInvestmentRate(s, 0.2)
    const total = calc.totalMonthlyContrib(s)
    expect(total).toBeGreaterThan(0)
  })

  it('setInvestmentRate scales proportionally', () => {
    const s = defaultState('cz')
    const before = s.products['stocks'].monthly
    const ratioBefore = s.products['dip'].monthly / s.products['stocks'].monthly
    calc.setInvestmentRate(s, 0.3)
    const ratioAfter = s.products['dip'].monthly / s.products['stocks'].monthly
    expect(s.products['stocks'].monthly).not.toBe(before)
    expect(ratioAfter).toBeCloseTo(ratioBefore, 1)
  })

  it('defaultState invests about 10% of net across products', () => {
    const s = defaultState('pt')
    const net = calc.netSalary(s, s.salary)
    const total = calc.totalMonthlyContrib(s)
    expect(net).toBeGreaterThan(0)
    expect(total / net).toBeGreaterThan(0.07)
    expect(total / net).toBeLessThan(0.14)
  })

  it('setInvestmentRate at 10% does not zero all products for small net', () => {
    const s = defaultState('pt')
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
    }
    calc.setInvestmentRate(s, 0.1)
    const total = calc.totalMonthlyContrib(s)
    expect(total).toBeGreaterThan(0)
    const nonZero = Object.values(s.products).filter((p) => p.monthly > 0).length
    expect(nonZero).toBeGreaterThan(2)
  })

  it('country necessary expenses match modest living band', () => {
    for (const c of COUNTRIES) {
      expect(c.income.necessaryExpensesMonthly).toBe(c.livingStandardsMonthly.modest)
    }
  })

  it('simulate produces correct number of years', () => {
    const s = defaultState('cz')
    const { series } = calc.simulate(s)
    expect(series.length).toBe(s.lifeExp - s.currentAge + 1)
    expect(series[0].age).toBe(s.currentAge)
    expect(series[series.length - 1].age).toBe(s.lifeExp)
  })

  it('drawdown depletes the portfolio by life expectancy (no late rebound)', () => {
    const s = defaultState('cz')
    const { series } = calc.simulate(s)
    const peak = series.find((r) => r.age === s.retireAge)!
    const last = series[series.length - 1]
    expect(peak.total).toBeGreaterThan(1e6)
    expect(last.total).toBeLessThan(peak.total * 5e-4)
    let maxAfter = 0
    for (const pt of series) {
      if (pt.age >= s.retireAge && pt.total > maxAfter) maxAfter = pt.total
    }
    expect(maxAfter).toBe(peak.total)
  })

  it('pick deflates in real mode', () => {
    const s = defaultState('cz')
    s.realMode = true
    const sum = calc.summary(s)
    const picked = calc.pick(s, sum)
    expect(picked.portfolio).toBeLessThan(sum.portfolioNom)
    expect(picked.state).toBe(s.statePension)
  })

  it('real-mode retirement income uses a single today’s-money base', () => {
    const s = defaultState('cz')
    s.realMode = true
    const sum = calc.summary(s)
    const sim = calc.simulate(s)
    expect(sum.stateReal).toBe(statePensionMonthlyReal(s))
    expect(sum.totalMonthlyReal).toBeCloseTo(sum.afterTaxReal + sum.stateReal, 6)
    expect(calc.retirementIncomeForRatio(s, sum)).toBe(sum.totalMonthlyReal)
    expect(calc.pick(s, sum).total).toBe(sum.totalMonthlyReal)
    expect(sum.afterTaxReal).toBeCloseTo(
      afterTaxMonthlyFromPlannedReal(s, sim.plannedMonthlyReal, sim.grossDrawsByProductReal),
      4,
    )
  })

  it('nominal-mode retirement income escalates state pension to retirement', () => {
    const s = defaultState('cz')
    s.realMode = false
    const sum = calc.summary(s)
    expect(sum.stateNom).toBeCloseTo(statePensionMonthlyNominalAtRetire(s, sum.yearsToRetire), 4)
    expect(sum.totalMonthlyNom).toBeCloseTo(sum.afterTaxNom + sum.stateNom, 6)
    expect(sum.afterTaxNom).toBeCloseTo(
      sum.afterTaxReal * cumulativeInflationFactor(s, getCountry('cz'), sum.yearsToRetire),
      4,
    )
    expect(calc.retirementIncomeForRatio(s, sum)).toBe(sum.totalMonthlyNom)
  })

  it('pick uses nominal in future mode', () => {
    const s = defaultState('cz')
    s.realMode = false
    const sum = calc.summary(s)
    const picked = calc.pick(s, sum)
    expect(picked.portfolio).toBe(sum.portfolioNom)
    expect(picked.total).toBe(sum.totalMonthlyNom)
  })

  it('holds inflation-linked annualInvested roughly constant in real terms across years', () => {
    const s = defaultState('cz')
    s.scaleContributionsWithInflation = true
    s.realMode = true
    s.inflation = 0.04
    const { series } = calc.simulate(s)
    const acc = series.filter((p) => p.phase === 'accumulation')
    expect(acc.length).toBeGreaterThan(3)
    const first = acc[0].annualInvested!
    const mid = acc[Math.floor(acc.length / 2)].annualInvested!
    expect(mid).toBeGreaterThan(first)
    const pickedRows = calc.pick(s, calc.summary(s)).series
    const p0 = pickedRows.find((pt) => pt.age === acc[0].age)!.annualInvested!
    const pMid = pickedRows.find(
      (pt) => pt.age === acc[Math.floor(acc.length / 2)].age,
    )!.annualInvested!
    expect(pMid / p0).toBeCloseTo(1, 0)
  })

  it('inflation-linked contributions increase portfolio vs flat when enabled', () => {
    const base = defaultState('cz')
    base.scaleContributionsWithInflation = false
    const up = defaultState('cz')
    up.scaleContributionsWithInflation = true
    up.inflation = 0.03
    const nomScale = calc.summary(up).portfolioNom
    const nomFlat = calc.summary(base).portfolioNom
    expect(nomScale).toBeGreaterThan(nomFlat)
  })

  it('replacementRatio uses flat vs escalated net in nominal mode', () => {
    const s = defaultState('cz')
    s.realMode = false
    s.scaleSalaryWithInflation = false
    const sum = calc.summary(s)
    const rFlat = calc.replacementRatio(s, sum)
    const sUp = structuredClone(s)
    sUp.scaleSalaryWithInflation = true
    const rGrow = calc.replacementRatio(sUp, sum)
    expect(rGrow).toBeLessThan(rFlat)
  })

  it('UK profile simulates without referencing CZ-only product keys', () => {
    const s = defaultState('uk')
    const sum = calc.summary(s)
    expect(sum.portfolioNom).toBeGreaterThan(0)
    expect(Object.keys(sum.fvByProduct).sort()).toEqual(
      getCountry('uk')
        .products.map((p) => p.key)
        .sort(),
    )
  })

  it('every country has at least one product and a working netSalary', () => {
    for (const c of COUNTRIES) {
      expect(c.products.length).toBeGreaterThan(0)
      expect(c.netSalary(0)).toBe(0)
      expect(c.netSalary(1000)).toBeLessThanOrEqual(1000)
    }
  })

  it('contractor modes leave employee net untouched when contractorMode is null', () => {
    const s = defaultState('cz')
    const employeeNet = calc.netSalary(s, 58000)
    s.contractorMode = null
    expect(calc.netSalary(s, 58000)).toBe(employeeNet)
  })

  it('CZ paušální daň auto-selects the band from yearly revenue', () => {
    const s = defaultState('cz')
    s.contractorMode = 'pausal'
    // 60 000 Kč/mo → 720 000 Kč/yr (≤ 1M) → band 1, flat 8 716 Kč/mo.
    expect(calc.netSalary(s, 60_000)).toBe(60_000 - 8716)
    // 100 000 Kč/mo → 1.2M Kč/yr (≤ 1.5M) → band 2, flat 16 745 Kč/mo.
    expect(calc.netSalary(s, 100_000)).toBe(100_000 - 16_745)
    // 150 000 Kč/mo → 1.8M Kč/yr (≤ 2M) → band 3, flat 27 139 Kč/mo.
    expect(calc.netSalary(s, 150_000)).toBe(150_000 - 27_139)
    expect(calc.netSalary(s, 0)).toBe(0)
  })

  it('CZ paušál falls back to income-tax math when yearly revenue > 2M Kč', () => {
    const s = defaultState('cz')
    s.contractorMode = 'pausal'
    // 200 000 Kč/mo → 2.4M Kč/yr — above the paušál cap → income-tax formula.
    // 23%-rate threshold is unified with the employee path at 140 000 Kč/mo.
    const threshold = 140_000
    const tax = threshold * 0.15 + (200_000 - threshold) * 0.23
    expect(calc.netSalary(s, 200_000)).toBeCloseTo(200_000 - tax, 0)
  })

  it('CZ OSVČ income-tax mode applies 15% below threshold and 23% above', () => {
    const s = defaultState('cz')
    s.contractorMode = 'income-tax'
    // 23%-rate threshold unified with the employee path at 140 000 Kč/mo
    // (≈ 1 680 000 Kč/yr ≈ 36× average wage).
    // At 100k/mo (below threshold): tax = 100k * 0.15 = 15k → net 85k.
    expect(calc.netSalary(s, 100_000)).toBeCloseTo(85_000, 0)
    // At 200k/mo (above threshold): tax = 140 000 * 0.15 + 60 000 * 0.23.
    const threshold = 140_000
    const tax = threshold * 0.15 + (200_000 - threshold) * 0.23
    expect(calc.netSalary(s, 200_000)).toBeCloseTo(200_000 - tax, 0)
  })

  it('UA ФОП group 3 charges 5% unified + 5% military + min ESV', () => {
    const s = defaultState('ua')
    s.contractorMode = 'fop-3'
    // 50 000 ₴ revenue → 50 000*0.90 - 1 760 = 43 240 ₴ net.
    expect(calc.netSalary(s, 50_000)).toBeCloseTo(43_240, 0)
  })

  it('unknown contractorMode falls back to employee netSalary', () => {
    const s = defaultState('cz')
    const employeeNet = calc.netSalary(s, 58000)
    s.contractorMode = 'totally-made-up'
    expect(calc.netSalary(s, 58000)).toBe(employeeNet)
  })

  it('contractor mode keys from another country do not leak across switches', () => {
    const s = defaultState('ca')
    const employeeNet = calc.netSalary(s, 6_000)
    s.contractorMode = 'fop-3' // UA key — not a valid CA mode → ignored
    expect(getCountry('ca').contractor?.modes.some((m) => m.key === 'fop-3')).toBe(false)
    expect(calc.netSalary(s, 6_000)).toBe(employeeNet)
  })

  it('UA stocks fx blended uses asset return plus linked inflation drift', () => {
    const withFx = defaultState('ua')
    for (const p of getCountry('ua').products) {
      if (p.key !== 'stocks') withFx.products[p.key].monthly = 0
    }
    withFx.products['stocks'].returnModel = 'fxBlended'
    withFx.products['stocks'].assetReturn = 0.07
    withFx.products['stocks'].fxDriftLinked = true
    withFx.inflation = 0.08

    const noFx = structuredClone(withFx)
    noFx.products['stocks'].fxDriftLinked = false
    noFx.products['stocks'].fxDrift = 0

    const sumFx = calc.summary(withFx)
    const sumNoFx = calc.summary(noFx)
    expect(sumFx.portfolioNom).toBeGreaterThan(sumNoFx.portfolioNom)
  })

  it('UA stocks simple mode matches fx mode with zero drift at same return', () => {
    const base = defaultState('ua')
    for (const p of getCountry('ua').products) {
      if (p.key !== 'stocks') base.products[p.key].monthly = 0
    }
    base.products['stocks'].monthly = 5000

    const simple = structuredClone(base)
    simple.products['stocks'].returnModel = 'simple'
    simple.products['stocks'].returnRate = 0.05

    const fx = structuredClone(base)
    fx.products['stocks'].returnModel = 'fxBlended'
    fx.products['stocks'].assetReturn = 0.05
    fx.products['stocks'].fxDriftLinked = false
    fx.products['stocks'].fxDrift = 0

    expect(calc.summary(simple).portfolioNom).toBeCloseTo(calc.summary(fx).portfolioNom, 0)
  })

  it('initialBalance seeds y=0 and grows by return only when monthly is zero', () => {
    // Use `deposits` (cash factor mix, σ ≈ 0.01) so the σ²/2 variance drag is
    // ~5e-5 per year — over 33y it shaves ≤0.2% off the balance, which is well
    // within the "no growth" intent of this test.
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
      s.products[k].initialBalance = 0
      s.products[k].returnRate = 0
      s.products[k].feesAnnual = 0
      s.products[k].returnModel = 'simple'
    }
    s.products['deposits'].initialBalance = 1_000_000
    const { series } = calc.simulate(s)
    expect(series[0].total).toBe(1_000_000)
    const atRetire = series.find((r) => r.age === s.retireAge)!
    expect(atRetire.total / 1_000_000).toBeGreaterThan(0.99)
    expect(atRetire.total / 1_000_000).toBeLessThanOrEqual(1)
  })

  it('initialBalance compounds at the geometric (variance-drag-adjusted) rate', () => {
    const s = defaultState('cz')
    s.currentAge = 40
    s.retireAge = 50
    s.lifeExp = 51
    s.scaleContributionsWithInflation = false
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
      s.products[k].initialBalance = 0
      s.products[k].returnRate = 0
      s.products[k].feesAnnual = 0
      s.products[k].returnModel = 'simple'
    }
    s.products['stocks'].initialBalance = 1_000_000
    s.products['stocks'].returnRate = 0.05
    const { series } = calc.simulate(s)
    const atRetire = series.find((r) => r.age === s.retireAge)!
    // Deterministic compounds at μ − σ²/2; CZ stocks factorMix is 100% equity → σ = 0.17.
    const stocksDef = getCountry('cz').products.find((p) => p.key === 'stocks')!
    const geo = 0.05 - 0.5 * Math.pow(productSigmaFromMix(resolveFactorMix(stocksDef)), 2)
    expect(atRetire.total).toBeCloseTo(1_000_000 * Math.pow(1 + geo, 10), -1)
  })

  describe('yearsUntilFI', () => {
    it('returns null with non-positive target when contributions exceed net salary', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lifestyle'
      const net = calc.netSalary(s, s.salary)
      for (const k of Object.keys(s.products)) s.products[k].monthly = 0
      s.products['stocks'].monthly = net + 1000
      const out = calc.yearsUntilFI(s, calc.summary(s))
      expect(out.years).toBeNull()
      expect(out.target).toBeLessThanOrEqual(0)
    })

    it('returns 0 when starting balance already meets the FI target', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lifestyle'
      for (const k of Object.keys(s.products)) s.products[k].monthly = 0
      const net = calc.netSalary(s, s.salary)
      const target = net * 12 * 25
      s.products['stocks'].monthly = 0
      s.products['stocks'].initialBalance = target * 2
      const out = calc.yearsUntilFI(s, calc.summary(s))
      expect(out.years).toBe(0)
      expect(out.target).toBeGreaterThan(0)
    })

    it('returns a finite year count when FI is reached before retirement', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lifestyle'
      s.currentAge = 25
      s.retireAge = 70
      const out = calc.yearsUntilFI(s, calc.summary(s))
      expect(out.target).toBeGreaterThan(0)
      if (out.years !== null) {
        expect(out.years).toBeGreaterThan(0)
        expect(out.years).toBeLessThanOrEqual(s.retireAge - s.currentAge)
      }
    })

    it('lean mode uses necessaryExpenses as the baseline', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lean'
      s.necessaryExpenses = 10_000
      const out = calc.yearsUntilFI(s, calc.summary(s))
      expect(out.target).toBe(10_000 * 12 * 25)
    })

    it('lean mode returns null target when necessaryExpenses is zero', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lean'
      s.necessaryExpenses = 0
      const out = calc.yearsUntilFI(s, calc.summary(s))
      expect(out.years).toBeNull()
      expect(out.target).toBe(0)
    })

    it('returns null when FI is not reached before retireAge', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lifestyle'
      s.currentAge = 60
      s.retireAge = 62
      for (const k of Object.keys(s.products)) {
        s.products[k].monthly = 100
        s.products[k].initialBalance = 0
      }
      const out = calc.yearsUntilFI(s, calc.summary(s))
      expect(out.years).toBeNull()
      expect(out.target).toBeGreaterThan(0)
    })
  })

  describe('coastFI', () => {
    it('shares the FI target with yearsUntilFI', () => {
      const s = defaultState('cz')
      const summary = calc.summary(s)
      expect(calc.coastFI(s, summary).target).toBe(calc.yearsUntilFI(s, summary).target)
    })

    it('returns not-reached with a non-positive target (lean, zero necessities)', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lean'
      s.necessaryExpenses = 0
      const out = calc.coastFI(s, calc.summary(s))
      expect(out.reached).toBe(false)
      expect(out.age).toBeNull()
      expect(out.target).toBe(0)
    })

    it('reports reached at the current age when existing balances already exceed the target', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lifestyle'
      for (const k of Object.keys(s.products)) s.products[k].monthly = 0
      // With contributions zeroed the lifestyle target is net × 12 × 25.
      const target = calc.yearsUntilFI(s, calc.summary(s)).target
      s.products['stocks'].initialBalance = target * 2
      const out = calc.coastFI(s, calc.summary(s))
      expect(out.reached).toBe(true)
      expect(out.age).toBe(s.currentAge)
    })

    it('ignores ongoing contributions — a zero-starting-balance plan never coasts however large the deposits', () => {
      const s = defaultState('cz')
      s.fiTargetMode = 'lifestyle'
      s.currentAge = 30
      s.retireAge = 65
      for (const k of Object.keys(s.products)) s.products[k].initialBalance = 0
      // Material contributions: these DO build a real portfolio…
      s.products['stocks'].monthly = 5000
      const summary = calc.summary(s)
      expect(summary.portfolioNom).toBeGreaterThan(0)
      // …but Coast-FIRE drops them, so a pot seeded only by contributions can't coast.
      const out = calc.coastFI(s, summary)
      expect(out.reached).toBe(false)
      expect(out.age).toBeNull()
      expect(out.target).toBeGreaterThan(0)
    })
  })

  it('real-constant drawdown keeps real spending flat (planned monthly real ≈ afterTaxReal / (1-tax))', () => {
    // Under the real-constant policy the deterministic engine pays a constant real monthly draw;
    // afterTaxReal divided by the share-weighted (1 − tax) should recover that planned real value.
    const s = defaultState('cz')
    s.realMode = true
    const sim = calc.simulate(s)
    const sum = calc.summary(s)
    // afterTaxReal is share-weighted post-tax; reconstruct expected post-tax of plannedMonthlyReal.
    const country = getCountry(s.countryId)
    const atRetire = sim.series.find((r) => r.age === s.retireAge)!
    const portfolioReal = atRetire.total / cumulativeInflationFactor(s, country, sum.yearsToRetire)
    expect(portfolioReal).toBeGreaterThan(0)
    expect(sim.plannedMonthlyReal).toBeGreaterThan(0)
    // afterTaxReal = plannedMonthlyReal × share-weighted (1 − tax). With CZ defaults all products
    // have tax rates < 0.16; the post-tax should be a sensible fraction of pre-tax.
    expect(sum.afterTaxReal).toBeLessThan(sim.plannedMonthlyReal)
    expect(sum.afterTaxReal).toBeGreaterThan(sim.plannedMonthlyReal * 0.8)
  })

  it('first-year nominal monthly draw = planned real monthly × inflation factor at retirement', () => {
    const s = defaultState('cz')
    const sim = calc.simulate(s)
    const sum = calc.summary(s)
    const country = getCountry(s.countryId)
    const inflMult = cumulativeInflationFactor(s, country, sum.yearsToRetire)
    expect(sum.monthlyGrossNom).toBeCloseTo(sim.plannedMonthlyReal * inflMult, 4)
  })

  it('plannedGrossDrawMonthly is the constant real draw in real mode, first-year nominal otherwise', () => {
    // Regression for the Dashboard snapshot bug: real-mode display deflated the first-year
    // nominal draw by each row's age, so real spending appeared to shrink over retirement.
    // The drawdown policy is real-constant, so the displayed real draw must be a single
    // constant (= planned real monthly draw), and nominal mode must show the first-year figure.
    const s = defaultState('cz')
    const sim = calc.simulate(s)

    const nom = calc.summary({ ...s, realMode: false })
    expect(calc.plannedGrossDrawMonthly({ ...s, realMode: false }, nom)).toBeCloseTo(
      nom.monthlyGrossNom,
      6,
    )

    const real = calc.summary({ ...s, realMode: true })
    const country = getCountry(s.countryId)
    const inflMult = cumulativeInflationFactor(s, country, real.yearsToRetire)
    const displayedReal = calc.plannedGrossDrawMonthly({ ...s, realMode: true }, real)
    // Equals the retirement-date-deflated first-year nominal draw …
    expect(displayedReal).toBeCloseTo(real.monthlyGrossNom / inflMult, 6)
    // … which is exactly the constant planned real draw — not a per-age declining figure.
    expect(displayedReal).toBeCloseTo(sim.plannedMonthlyReal, 4)
    // With positive inflation the real draw is strictly below the future nominal figure.
    expect(inflMult).toBeGreaterThan(1)
    expect(displayedReal).toBeLessThan(real.monthlyGrossNom)
  })

  it('annualInvestedPerProductWithScale sums to the pooled annualInvestedWithScale', () => {
    const s = defaultState('cz')
    for (const scale of [1, 1.5, 2.7]) {
      const perProduct = calc.annualInvestedPerProductWithScale(s, scale)
      const pooled = calc.annualInvestedWithScale(s, scale)
      const sum = Object.values(perProduct).reduce((a, b) => a + b, 0)
      expect(sum).toBeCloseTo(pooled, 6)
    }
    // Also exercise per-product values include state bonuses (DPS row should exceed user monthly·12).
    const perProduct = calc.annualInvestedPerProductWithScale(s, 1)
    expect(perProduct['dps']).toBeGreaterThan(0)
  })

  describe('variance drag (geometric mean in deterministic projection)', () => {
    it('all-equity single-product portfolio compounds at μ − σ²/2', () => {
      // Verifies that simulate() applies the variance drag during accumulation.
      // CZ stocks: 100%-equity factorMix → σ = 0.17. Setting an initial balance and
      // zero monthly contributions makes the closed-form `(1 + r_geo)^years` exact.
      const s = defaultState('cz')
      s.currentAge = 30
      s.retireAge = 60
      s.lifeExp = 61
      s.scaleContributionsWithInflation = false
      for (const k of Object.keys(s.products)) {
        s.products[k].monthly = 0
        s.products[k].initialBalance = 0
        s.products[k].returnRate = 0
        s.products[k].feesAnnual = 0
        s.products[k].returnModel = 'simple'
      }
      s.products['stocks'].initialBalance = 1_000_000
      s.products['stocks'].returnRate = 0.08
      const stocksDef = getCountry('cz').products.find((p) => p.key === 'stocks')!
      const sigma = productSigmaFromMix(resolveFactorMix(stocksDef))
      const rGeo = 0.08 - 0.5 * sigma * sigma
      const expected = 1_000_000 * Math.pow(1 + rGeo, 30)
      const atRetire = calc.simulate(s).series.find((r) => r.age === s.retireAge)!
      expect(atRetire.total).toBeCloseTo(expected, -1)
      // And the arithmetic-mean trajectory would have been materially higher:
      const naiveArith = 1_000_000 * Math.pow(1.08, 30)
      expect(naiveArith).toBeGreaterThan(expected * 1.3)
    })

    it('annual-lump FV with monthly contributions matches the closed-form geometric annuity', () => {
      // simulate() uses annual lump-sum accumulation (12 × monthly added at year-end),
      // compounding at the geometric rate. Closed form (initialBalance = 0):
      //   FV = annual × ((1 + r_geo)^n − 1) / r_geo
      const s = defaultState('cz')
      s.currentAge = 30
      s.retireAge = 40
      s.lifeExp = 41
      s.scaleContributionsWithInflation = false
      for (const k of Object.keys(s.products)) {
        s.products[k].monthly = 0
        s.products[k].initialBalance = 0
        s.products[k].returnRate = 0
        s.products[k].feesAnnual = 0
        s.products[k].returnModel = 'simple'
      }
      s.products['stocks'].monthly = 1000
      s.products['stocks'].returnRate = 0.07
      const stocksDef = getCountry('cz').products.find((p) => p.key === 'stocks')!
      const sigma = productSigmaFromMix(resolveFactorMix(stocksDef))
      const r = 0.07 - 0.5 * sigma * sigma
      // CZ stocks has no bonus and no employer match → annual flow into the pot is 12 × 1000.
      const annual = 12 * 1000
      const years = 10
      const expected = (annual * (Math.pow(1 + r, years) - 1)) / r
      const atRetire = calc.simulate(s).series.find((row) => row.age === s.retireAge)!
      expect(atRetire.total).toBeCloseTo(expected, -1)
      // Sanity: an arithmetic-rate annuity would be materially larger.
      const naive = (annual * (Math.pow(1.07, years) - 1)) / 0.07
      expect(naive).toBeGreaterThan(atRetire.total * 1.05)
    })
  })

  it('modelInflationVolatility raises deterministic deflator for high-σ country', () => {
    const on = defaultState('ua')
    on.modelInflationVolatility = true
    const off = defaultState('ua')
    off.modelInflationVolatility = false
    const years = on.retireAge - on.currentAge
    const country = getCountry('ua')
    const multOn = cumulativeInflationFactor(on, country, years)
    const multOff = cumulativeInflationFactor(off, country, years)
    expect(multOn).toBeGreaterThan(multOff)
    const sumOn = calc.summary(on)
    const sumOff = calc.summary(off)
    expect(sumOn.portfolioReal).toBeLessThan(sumOff.portfolioReal)
  })

  describe('fees', () => {
    it('zero fees everywhere reproduces the pre-fees portfolio number', () => {
      // Equivalence: feesAnnual = 0 across all products + retirement-return drag = 0
      // ⇒ engine math is identical to the historical (no-fees) version. This is the
      // backwards-compatibility invariant for users who haven't touched the new slider.
      const s = defaultState('cz')
      for (const k of Object.keys(s.products)) s.products[k].feesAnnual = 0
      const sumFree = calc.summary(s)
      expect(sumFree.lifetimeFeesNom).toBe(0)
      expect(sumFree.lifetimeFeesReal).toBe(0)
      expect(sumFree.portfolioNom).toBeGreaterThan(0)
    })

    it('1% fees on a single-product portfolio match a directly-lower return rate', () => {
      // Within ~3% over 30y: linear fee subtraction yields the same compound trajectory as
      // entering the same net rate directly (PMT/drawdown identical; only accumulation evolves).
      const a = defaultState('cz')
      const b = defaultState('cz')
      for (const k of Object.keys(a.products)) {
        a.products[k].monthly = 0
        a.products[k].initialBalance = 0
        a.products[k].returnRate = 0
        a.products[k].feesAnnual = 0
        b.products[k].monthly = 0
        b.products[k].initialBalance = 0
        b.products[k].returnRate = 0
        b.products[k].feesAnnual = 0
      }
      a.products['stocks'].monthly = 1000
      a.products['stocks'].returnRate = 0.07
      a.products['stocks'].feesAnnual = 0.01
      b.products['stocks'].monthly = 1000
      b.products['stocks'].returnRate = 0.06
      b.products['stocks'].feesAnnual = 0
      const fvA = calc.summary(a).fvByProduct['stocks']
      const fvB = calc.summary(b).fvByProduct['stocks']
      expect(fvA).toBeCloseTo(fvB, -2) // within ~$100 over the horizon — rounding only
    })

    it('higher fees yield a lower portfolio than lower fees, all else equal', () => {
      const lo = defaultState('cz')
      const hi = defaultState('cz')
      // Make life-insurance the only contributing product so the comparison is unambiguous.
      for (const k of Object.keys(lo.products)) {
        lo.products[k].monthly = 0
        hi.products[k].monthly = 0
      }
      lo.products['insurance'].monthly = 2000
      hi.products['insurance'].monthly = 2000
      lo.products['insurance'].feesAnnual = 0.005
      hi.products['insurance'].feesAnnual = 0.025
      expect(calc.summary(hi).portfolioNom).toBeLessThan(calc.summary(lo).portfolioNom)
    })

    it('lifetimeFeesNom is non-zero with default fees and is deflated correctly', () => {
      const s = defaultState('cz')
      const sum = calc.summary(s)
      expect(sum.lifetimeFeesNom).toBeGreaterThan(0)
      const country = getCountry(s.countryId)
      const inflMult = cumulativeInflationFactor(s, country, sum.yearsToRetire)
      expect(sum.lifetimeFeesReal).toBeCloseTo(sum.lifetimeFeesNom / inflMult, 6)
    })
  })

  describe('withdrawal sequencing', () => {
    it('proRata returns one group with all products', () => {
      const s = defaultState('cz')
      s.withdrawalStrategy = 'proRata'
      const country = getCountry(s.countryId)
      const groups = withdrawalGroups(s)
      expect(groups.length).toBe(1)
      expect(groups[0].sort()).toEqual(country.products.map((p) => p.key).sort())
    })

    it('taxableFirst groups products into taxable → taxDeferred → taxFree buckets', () => {
      const s = defaultState('us') // has all three categories
      s.withdrawalStrategy = 'taxableFirst'
      const country = getCountry(s.countryId)
      const groups = withdrawalGroups(s)
      expect(groups.length).toBe(3)
      // First group (taxable) must precede taxDeferred which must precede taxFree.
      const cats = groups.map((g) => country.products.find((p) => p.key === g[0])!.taxCategory)
      expect(cats).toEqual(['taxable', 'taxDeferred', 'taxFree'])
    })

    it('taxEfficient: explicit withdrawalPriority sorts before any tax-rate-derived priority', () => {
      // A product with explicit withdrawalPriority must be drained before all
      // implicit-priority products, including other 0%-tax products. This is the regression
      // guard for the original `priority ?? round(taxRate * 10000)` mapping which would
      // have lumped explicit-0 with implicit-0%-tax.
      const s = defaultState('cz')
      s.withdrawalStrategy = 'taxEfficient'
      // Forge a product priority override on dip (taxRate 0% by default) to push it first.
      const country = getCountry(s.countryId)
      const dipDef = country.products.find((p) => p.key === 'dip')!
      const original = dipDef.withdrawalPriority
      try {
        ;(dipDef as { withdrawalPriority?: number }).withdrawalPriority = 0
        const groups = withdrawalGroups(s)
        // dip must be ALONE in the first group, not pooled with the other 0%-tax products.
        expect(groups[0]).toEqual(['dip'])
      } finally {
        if (original === undefined)
          delete (dipDef as { withdrawalPriority?: number }).withdrawalPriority
        else (dipDef as { withdrawalPriority?: number }).withdrawalPriority = original
      }
    })

    it('taxEfficient orders groups by ascending tax rate', () => {
      const s = defaultState('cz')
      s.withdrawalStrategy = 'taxEfficient'
      const groups = withdrawalGroups(s)
      // The 0% products (stocks, dip, dps, savings, insurance) share priority 0 → one group.
      // Bonds and bank deposits both have 15% → second group (country.products order).
      expect(groups.length).toBe(2)
      const lastGroup = groups[groups.length - 1]
      expect(lastGroup).toEqual(['bonds', 'deposits'])
    })

    it('taxFree wrapper drained last under taxableFirst (CZ DIP retains balance)', () => {
      // Build a CZ state where DIP and deposits are the only products.
      const s = defaultState('cz')
      for (const k of Object.keys(s.products)) {
        s.products[k].monthly = 0
        s.products[k].initialBalance = 0
      }
      s.products['dip'].initialBalance = 500_000
      s.products['deposits'].initialBalance = 500_000
      s.withdrawalStrategy = 'taxableFirst'
      const sim = calc.simulate(s)
      // First year of drawdown: deposits should have given up far more than DIP.
      const firstRetIdx = sim.series.findIndex((r) => r.age === s.retireAge)
      const firstYearOfDrawdown = sim.series[firstRetIdx + 1]
      const depositsDrop =
        sim.series[firstRetIdx].balances['deposits'] - firstYearOfDrawdown.balances['deposits']
      const dipDrop = sim.series[firstRetIdx].balances['dip'] - firstYearOfDrawdown.balances['dip']
      expect(depositsDrop).toBeGreaterThan(0)
      expect(dipDrop).toBeLessThan(depositsDrop * 0.1)
    })

    it('taxableFirst minimises lifetime tax vs. proRata vs. taxEfficient (CZ defaults)', () => {
      // For CZ the only taxed product is `deposits` (15% on interest); the rest are 0%.
      // Draining `deposits` first ("taxableFirst") shrinks the taxed balance fastest, so its
      // lifetime tax contribution is smallest. "taxEfficient" (lowest-tax-first) does the
      // opposite: it lets the 15%-tax product compound across all retirement years before
      // being drained, so more cumulative Kč flow through that 15% bucket — making it the
      // worst of the three for the lifetime tax bill in this profile. Confirms the
      // labelling-vs-behaviour caveat called out in INFO.withdrawalStrategy.
      const mk = (strategy: 'proRata' | 'taxableFirst' | 'taxEfficient') => {
        const s = defaultState('cz')
        s.withdrawalStrategy = strategy
        return calc.summary(s).lifetimeWithdrawalTaxNom
      }
      const taxFirst = mk('taxableFirst')
      const proRata = mk('proRata')
      const lowestFirst = mk('taxEfficient')
      expect(taxFirst).toBeLessThanOrEqual(proRata + 1e-6)
      expect(proRata).toBeLessThanOrEqual(lowestFirst + 1e-6)
    })

    it('depletionAge is null for a well-funded CZ default plan', () => {
      const s = defaultState('cz')
      expect(calc.summary(s).depletionAge).toBeNull()
    })

    it('depletionAge fires (finite, mid-retirement) when a fixed draw overshoots the pot', () => {
      // Deterministically force an overshoot: a real starting pot drawn at a high fixed rate
      // with no growth must run dry strictly before lifeExp (and strictly after retireAge,
      // since the first draw can't empty a positive pot). The old version of this test only
      // asserted `typeof x === 'number' || x === null`, which is always true.
      const s = defaultState('cz')
      s.inflation = 0
      s.modelInflationVolatility = false
      s.retirementReturn = 0
      s.withdrawalMode = 'fixedRate'
      s.withdrawalRate = 0.2 // 20%/yr of a flat pot ⇒ depleted well before lifeExp
      for (const k of Object.keys(s.products)) {
        s.products[k].monthly = 0
        s.products[k].initialBalance = 0
        s.products[k].returnRate = 0
        s.products[k].feesAnnual = 0
      }
      s.products['deposits'].initialBalance = 1_000_000

      const dep = calc.summary(s).depletionAge
      expect(dep).not.toBeNull()
      expect(Number.isFinite(dep!)).toBe(true)
      expect(dep!).toBeGreaterThan(s.retireAge)
      expect(dep!).toBeLessThan(s.lifeExp)
    })

    it('afterTaxMonthlyFromPlannedReal weights tax by lifetime gross draws, not balance', () => {
      const s = defaultState('cz')
      const planned = 10_000
      // 100% of draws came from deposits (15% tax) → after-tax = 8 500.
      const fromDeposits: Record<string, number> = {}
      for (const k of Object.keys(s.products)) fromDeposits[k] = 0
      fromDeposits['deposits'] = 1_000_000
      expect(afterTaxMonthlyFromPlannedReal(s, planned, fromDeposits)).toBeCloseTo(8_500, 4)
      // 100% of draws came from dip (0% tax) → after-tax = 10 000.
      const fromDip: Record<string, number> = {}
      for (const k of Object.keys(s.products)) fromDip[k] = 0
      fromDip['dip'] = 1_000_000
      expect(afterTaxMonthlyFromPlannedReal(s, planned, fromDip)).toBeCloseTo(10_000, 4)
    })

    it('afterTaxReal weights tax by real draws, not inflation-inflated nominal draws', () => {
      // taxableFirst drains products in tax order, so different (differently-taxed) products are
      // active in different retirement years. With inflation, a nominal draw ledger over-weights
      // products drained late (their nominal amounts are larger). The real ledger keeps every
      // year's spend in today's money, so summary() must weight afterTaxReal by the real ledger.
      const s = defaultState('cz')
      s.withdrawalStrategy = 'taxableFirst'
      s.inflation = 0.05
      const sim = calc.simulate(s)
      const sum = calc.summary(s)
      const realWeighted = afterTaxMonthlyFromPlannedReal(
        s,
        sim.plannedMonthlyReal,
        sim.grossDrawsByProductReal,
      )
      const nomWeighted = afterTaxMonthlyFromPlannedReal(
        s,
        sim.plannedMonthlyReal,
        sim.grossDrawsByProductNom,
      )
      // summary() reports the real-weighted figure …
      expect(sum.afterTaxReal).toBeCloseTo(realWeighted, 4)
      // … and that genuinely differs from the old nominal-weighted value the bug used.
      expect(Math.abs(realWeighted - nomWeighted)).toBeGreaterThan(1)
      // Sanity: real draws are strictly smaller than nominal (inflation deflated away).
      const totReal = Object.values(sim.grossDrawsByProductReal).reduce((a, b) => a + b, 0)
      const totNom = Object.values(sim.grossDrawsByProductNom).reduce((a, b) => a + b, 0)
      expect(totReal).toBeGreaterThan(0)
      expect(totReal).toBeLessThan(totNom)
    })

    it('proRata makes real and nominal draw weighting agree (constant product mix)', () => {
      // Under pro-rata every product is drained in proportion each month, so the draw mix is
      // constant over time and the nominal/real deflator cancels — afterTaxReal is unaffected.
      const s = defaultState('cz')
      s.withdrawalStrategy = 'proRata'
      s.inflation = 0.05
      const sim = calc.simulate(s)
      const realWeighted = afterTaxMonthlyFromPlannedReal(
        s,
        sim.plannedMonthlyReal,
        sim.grossDrawsByProductReal,
      )
      const nomWeighted = afterTaxMonthlyFromPlannedReal(
        s,
        sim.plannedMonthlyReal,
        sim.grossDrawsByProductNom,
      )
      expect(realWeighted).toBeCloseTo(nomWeighted, 4)
    })

    it('lifetimeWithdrawalTaxReal equals nom deflated to retirement', () => {
      const s = defaultState('cz')
      const sum = calc.summary(s)
      const country = getCountry(s.countryId)
      const inflMult = cumulativeInflationFactor(s, country, sum.yearsToRetire)
      expect(sum.lifetimeWithdrawalTaxReal).toBeCloseTo(sum.lifetimeWithdrawalTaxNom / inflMult, 6)
    })
  })

  describe('withdrawal sizing (fixedRate vs amortized)', () => {
    it('fixedRate year-one real draw equals rate × real portfolio at retirement', () => {
      const s = defaultState('cz')
      s.withdrawalMode = 'fixedRate'
      s.withdrawalRate = 0.04
      const sum = calc.summary(s)
      // The planned real-constant draw is the 4% rule applied to the real pot at retirement.
      const expectedMonthlyReal = (0.04 * sum.portfolioReal) / 12
      // afterTaxReal applies the lifetime-weighted net rate, so compare the gross planned draw
      // via monthlyGrossNom deflated back to today's money (first-year nominal ÷ inflation factor).
      const country = getCountry(s.countryId)
      const inflMult = cumulativeInflationFactor(s, country, sum.yearsToRetire)
      const plannedMonthlyRealGross = sum.monthlyGrossNom / inflMult
      expect(plannedMonthlyRealGross).toBeCloseTo(expectedMonthlyReal, 4)
    })

    it('amortized remains the default (PMT depletes the pot at lifeExp, no early depletion)', () => {
      const s = defaultState('cz')
      expect(s.withdrawalMode).toBe('amortized')
      const sum = calc.summary(s)
      // The default plan is sized to deplete exactly at lifeExp — no mid-retirement depletion flag.
      expect(sum.depletionAge).toBeNull()
    })

    it('a higher fixed withdrawal rate depletes the pot no later than a lower one', () => {
      const low = defaultState('cz')
      low.withdrawalMode = 'fixedRate'
      low.withdrawalRate = 0.03
      const high = { ...structuredClone(low), withdrawalRate: 0.12 }
      const depLow = calc.summary(low).depletionAge
      const depHigh = calc.summary(high).depletionAge
      // A very high rate must deplete before lifeExp.
      expect(depHigh).not.toBeNull()
      // And it must do so no later than the lower rate (which may not deplete at all → null).
      if (depLow !== null) expect(depHigh!).toBeLessThanOrEqual(depLow)
    })
  })

  describe('closed-form drawdown / tax (synthetic, inflation = 0)', () => {
    // A deliberately tiny, fully analytic portfolio. Retirement starts today
    // (currentAge === retireAge ⇒ no accumulation, so no variance drag and the at-retirement
    // pot is exactly the seeded balances), inflation is exactly 0 (nominal === real and the
    // monthly draw never escalates), and fees are 0. The drawdown then reduces to a textbook
    // end-of-period annuity: each month the pot grows at r = retirementReturn / 12 and pays a
    // constant PMT, depleting to ~0 after n = yearsInRetirement × 12 months. This lets us check
    // the gross draw, after-tax income, lifetime tax, and depletion age against closed forms.
    function synthState() {
      const s = defaultState('cz')
      s.currentAge = 60
      s.retireAge = 60
      s.lifeExp = 70 // 10 retirement years → n = 120 monthly draws
      s.inflation = 0
      s.modelInflationVolatility = false
      s.scaleContributionsWithInflation = false
      s.retirementReturn = 0.06
      s.withdrawalStrategy = 'proRata'
      for (const k of Object.keys(s.products)) {
        s.products[k].monthly = 0
        s.products[k].initialBalance = 0
        s.products[k].returnRate = 0
        s.products[k].feesAnnual = 0
        s.products[k].returnModel = 'simple'
      }
      return s
    }

    // Documented PMT (calc.plannedMonthlyReal): with inflation 0 the real monthly rate equals
    // the nominal monthly rate, so this is the plain end-of-period annuity payment.
    function expectedPMT(portfolio: number, annualNominal: number, years: number) {
      const r = annualNominal / 12
      const n = Math.round(years * 12)
      return (portfolio * r) / (1 - Math.pow(1 + r, -n))
    }

    it('single 15%-tax product: gross, after-tax, lifetime tax, and no early depletion match closed form', () => {
      const s = synthState()
      s.products['deposits'].initialBalance = 1_000_000
      s.products['deposits'].taxRate = 0.15
      const sim = calc.simulate(s)
      const sum = calc.summary(s)

      const pmt = expectedPMT(1_000_000, 0.06, 10)
      // Planned real draw and headline gross (inflation 0 ⇒ nominal === real) equal the PMT.
      expect(sim.plannedMonthlyReal).toBeCloseTo(pmt, 2)
      expect(sum.monthlyGrossNom).toBeCloseTo(pmt, 2)
      // After-tax = gross × (1 − 0.15) for a wholly 15%-taxed draw.
      expect(sum.afterTaxReal).toBeCloseTo(pmt * 0.85, 2)
      // Sized to deplete exactly at lifeExp ⇒ no mid-retirement depletion flag.
      expect(sum.depletionAge).toBeNull()
      // 120 funded monthly draws of PMT each; the lifeExp year draws ~0.
      const totalDrawn = Object.values(sim.grossDrawsByProductNom).reduce((a, b) => a + b, 0)
      expect(totalDrawn).toBeCloseTo(pmt * 120, -1)
      // Every drawn Kč is taxed at 15%.
      expect(sum.lifetimeWithdrawalTaxNom).toBeCloseTo(totalDrawn * 0.15, 4)
      expect(sum.lifetimeWithdrawalTaxNom).toBeCloseTo(pmt * 120 * 0.15, -1)
    })

    it('mixed-tax pro-rata portfolio: after-tax is the balance-weighted net rate, tax tracks the taxed share', () => {
      const s = synthState()
      // 60% in a 0%-tax wrapper (dip), 40% in a 15%-tax product (deposits). Under pro-rata both
      // grow at the same rate and are drawn proportionally, so the 60/40 split is invariant for
      // the whole horizon — the draw mix never drifts.
      s.products['dip'].initialBalance = 600_000
      s.products['dip'].taxRate = 0
      s.products['deposits'].initialBalance = 400_000
      s.products['deposits'].taxRate = 0.15
      const sim = calc.simulate(s)
      const sum = calc.summary(s)

      const pmt = expectedPMT(1_000_000, 0.06, 10)
      expect(sim.plannedMonthlyReal).toBeCloseTo(pmt, 2)
      // Share-weighted net rate: 0.6 × 1.0 + 0.4 × 0.85 = 0.94.
      expect(sum.afterTaxReal).toBeCloseTo(pmt * 0.94, 2)
      // The real draw ledger reflects the 60/40 split exactly.
      const totReal = Object.values(sim.grossDrawsByProductReal).reduce((a, b) => a + b, 0)
      expect(sim.grossDrawsByProductReal['dip'] / totReal).toBeCloseTo(0.6, 6)
      expect(sim.grossDrawsByProductReal['deposits'] / totReal).toBeCloseTo(0.4, 6)
      // Only the 40% taxed flow pays 15%: tax = (deposits gross) × 0.15 = 0.4 × PMT × 120 × 0.15.
      expect(sum.lifetimeWithdrawalTaxNom).toBeCloseTo(
        sim.grossDrawsByProductNom['deposits'] * 0.15,
        4,
      )
      expect(sum.lifetimeWithdrawalTaxNom).toBeCloseTo(0.4 * pmt * 120 * 0.15, -1)
    })

    it('summary surfaces grossDrawsByProduct{Nom,Real}; under taxableFirst draw-share ≠ balance-share', () => {
      // Regression guard for the MoneyFlowSankey fix: under any non-proRata sequencing the
      // retirement-day balance share of a product does NOT match the share of withdrawals it
      // actually funds, so income visualisations must use grossDrawsByProduct, not fvByProduct.
      const s = synthState()
      s.products['dip'].initialBalance = 600_000 // 0%-tax wrapper
      s.products['dip'].taxRate = 0
      s.products['deposits'].initialBalance = 400_000 // 15%-tax wrapper
      s.products['deposits'].taxRate = 0.15
      s.withdrawalStrategy = 'taxableFirst'
      const sum = calc.summary(s)
      // The new Summary fields exist and equal the engine-internal ledgers.
      const sim = calc.simulate(s)
      expect(sum.grossDrawsByProductNom).toEqual(sim.grossDrawsByProductNom)
      expect(sum.grossDrawsByProductReal).toEqual(sim.grossDrawsByProductReal)
      const totDraw = Object.values(sum.grossDrawsByProductNom).reduce((a, b) => a + b, 0)
      const totFv = Object.values(sum.fvByProduct).reduce((a, b) => a + b, 0)
      const drawShareDeposits = sum.grossDrawsByProductNom['deposits'] / totDraw
      const balShareDeposits = sum.fvByProduct['deposits'] / totFv
      // Balance share at retirement is 40% (initialBalance ratio, zero growth, zero contributions).
      expect(balShareDeposits).toBeCloseTo(0.4, 6)
      // Under taxableFirst the smaller taxed wrapper is drained first → it hits zero a few years
      // in, after which the tax-free wrapper funds the rest of retirement. Total lifetime draws
      // from the taxed wrapper end up materially BELOW its retirement-day balance share. The
      // Sankey previously used balance share for income ribbons — this gap is exactly the
      // misrepresentation the fix removes.
      expect(Math.abs(drawShareDeposits - balShareDeposits)).toBeGreaterThan(0.05)
      expect(drawShareDeposits).toBeLessThan(balShareDeposits)
    })

    it('per-year series.draws reconcile with the lifetime grossDrawsByProductNom', () => {
      // The per-year ledger (SeriesPoint.draws, drives the draw-source chart) must be a pure
      // decomposition of the lifetime total — summing every drawdown year's per-product draw
      // recovers grossDrawsByProductNom exactly. proRata so both wrappers fund every year.
      const s = synthState()
      s.products['dip'].initialBalance = 600_000
      s.products['deposits'].initialBalance = 400_000
      s.withdrawalStrategy = 'proRata'
      const sim = calc.simulate(s)
      const drawdown = sim.series.filter((pt) => pt.phase === 'drawdown')
      // Accumulation rows carry no draws; drawdown rows always do.
      expect(sim.series.filter((pt) => pt.phase === 'accumulation').every((pt) => pt.draws == null))
      for (const k of Object.keys(sim.grossDrawsByProductNom)) {
        const summed = drawdown.reduce((a, pt) => a + (pt.draws?.[k] ?? 0), 0)
        expect(summed).toBeCloseTo(sim.grossDrawsByProductNom[k], 4)
      }
    })

    it('under taxableFirst the per-year draws show the sequencing handoff', () => {
      // The taxed wrapper is drained first, so early years are funded entirely by it; once it
      // empties a later year is funded by the tax-free wrapper with zero from the taxed one.
      // This handoff is exactly what the draw-source chart visualises (and is invisible in the
      // flat retirement-day balance split).
      const s = synthState()
      s.products['dip'].initialBalance = 600_000 // 0%-tax wrapper, funds later
      s.products['dip'].taxRate = 0
      s.products['deposits'].initialBalance = 400_000 // 15%-tax wrapper, drains first
      s.products['deposits'].taxRate = 0.15
      s.withdrawalStrategy = 'taxableFirst'
      const sim = calc.simulate(s)
      const dd = sim.series.filter((pt) => pt.phase === 'drawdown')
      // Year 1 is funded by the taxed wrapper only.
      expect(dd[0].draws?.['deposits']).toBeGreaterThan(0)
      expect(dd[0].draws?.['dip'] ?? 0).toBeCloseTo(0, 6)
      // A later year exists that the taxed wrapper no longer funds at all (it has emptied) while
      // the tax-free wrapper does — the handoff.
      const handoff = dd.find(
        (pt) => (pt.draws?.['deposits'] ?? 0) === 0 && (pt.draws?.['dip'] ?? 0) > 0,
      )
      expect(handoff).toBeDefined()
    })

    it('fixed-rate over-draw depletes at the closed-form age', () => {
      // 20%/yr of a 1,000,000 pot held real = 16,666.67/mo. With a 6% nominal return and 0
      // inflation the balance B_k = B0·(1+r)^k − d·((1+r)^k − 1)/r hits zero when
      // (1+r)^−k = 1 − B0·r/d = 0.70, i.e. k = −ln(0.70)/ln(1.005) ≈ 71.5 months. Month 72 is the
      // first short month, and months 61–72 all map to age 65 (age = 60 + floor((m−1)/12)), so
      // the engine flags depletion at age 65.
      const s = synthState()
      s.lifeExp = 80 // room well past the analytic depletion month
      s.products['deposits'].initialBalance = 1_000_000
      s.products['deposits'].taxRate = 0.15
      s.withdrawalMode = 'fixedRate'
      s.withdrawalRate = 0.2
      expect(calc.summary(s).depletionAge).toBe(65)
    })
  })

  describe('bracket-aware withdrawal tax (B5)', () => {
    // Effective lifetime tax rate on tax-deferred + taxable draws (nominal).
    function effectiveTaxRate(countryId: string, contribScale: number): number {
      const s = defaultState(countryId)
      for (const k of Object.keys(s.products)) {
        s.products[k] = { ...s.products[k], monthly: s.products[k].monthly * contribScale }
      }
      const sum = calc.summary(s)
      const gross = Object.values(sum.grossDrawsByProductNom).reduce((a, b) => a + b, 0)
      return gross > 0 ? sum.lifetimeWithdrawalTaxNom / gross : 0
    }

    it('CZ has no progressive schedule (flat path, unchanged behaviour)', () => {
      expect(getCountry('cz').retirementTaxBrackets).toBeUndefined()
    })

    it('UK/US/CA define a progressive retirement schedule starting at a 0% band', () => {
      for (const id of ['uk', 'us', 'ca']) {
        const brackets = getCountry(id).retirementTaxBrackets
        expect(brackets, id).toBeDefined()
        expect(brackets![0].rate, id).toBe(0) // personal allowance / standard deduction
      }
    })

    it('UK effective tax rate rises with draw size (progressive, not flat)', () => {
      // A flat per-product model gives the same effective rate at any scale; brackets push
      // larger annual tax-deferred draws into higher bands, so the rate must strictly rise.
      const small = effectiveTaxRate('uk', 0.4)
      const large = effectiveTaxRate('uk', 6)
      expect(large).toBeGreaterThan(small + 0.02)
    })

    it('UK income headline stays consistent with the bracket-aware lifetime tax', () => {
      const s = defaultState('uk')
      const sum = calc.summary(s)
      // afterTax must be strictly below the gross planned draw (tax was levied) and positive.
      expect(sum.afterTaxNom).toBeGreaterThan(0)
      expect(sum.afterTaxNom).toBeLessThan(sum.monthlyGrossNom)
    })

    it('UK withdrawal sequencing produces a non-trivial lifetime-tax spread', () => {
      const s = defaultState('uk')
      const taxes = (['proRata', 'taxableFirst', 'taxEfficient'] as const).map(
        (withdrawalStrategy) => calc.summary({ ...s, withdrawalStrategy }).lifetimeWithdrawalTaxNom,
      )
      const spread = Math.max(...taxes) - Math.min(...taxes)
      expect(spread).toBeGreaterThan(0)
    })
  })
})

describe('edge cases — currentAge === retireAge and depletion (T3.8)', () => {
  // Retirement starts today: zero accumulation years. The engine should skip accumulation
  // entirely and drop straight into drawdown.
  it('currentAge === retireAge ⇒ no accumulation years, series is drawdown from age 0', () => {
    const s = defaultState('cz')
    s.currentAge = 60
    s.retireAge = 60
    s.lifeExp = 80
    const sum = calc.summary(s)
    const sim = calc.simulate(s)

    expect(sum.yearsToRetire).toBe(0)
    // Series spans currentAge → lifeExp inclusive (one row per year).
    expect(sim.series).toHaveLength(s.lifeExp - s.currentAge + 1)
    expect(sim.series[0].age).toBe(s.currentAge)
    expect(sim.series[sim.series.length - 1].age).toBe(s.lifeExp)
    // The very first row is already drawdown — there is no accumulation phase at all.
    expect(sim.series[0].phase).toBe('drawdown')
    expect(sim.series.some((pt) => pt.phase === 'accumulation')).toBe(false)
  })

  // A fixed-rate draw far larger than the pot can sustain must exhaust it mid-retirement and
  // report a finite depletion age strictly inside (retireAge, lifeExp).
  it('an over-sized fixed-rate draw reports a finite mid-retirement depletion age', () => {
    const s = defaultState('cz')
    s.currentAge = 60
    s.retireAge = 60
    s.lifeExp = 80
    s.inflation = 0
    s.modelInflationVolatility = false
    s.retirementReturn = 0
    s.withdrawalMode = 'fixedRate'
    s.withdrawalRate = 0.5 // 50%/yr of a non-growing pot ⇒ depleted in ~2 years
    for (const k of Object.keys(s.products)) {
      s.products[k].monthly = 0
      s.products[k].initialBalance = 0
      s.products[k].returnRate = 0
      s.products[k].feesAnnual = 0
    }
    s.products['deposits'].initialBalance = 1_000_000
    const sum = calc.summary(s)

    expect(sum.depletionAge).not.toBeNull()
    expect(sum.depletionAge!).toBeGreaterThan(s.retireAge)
    expect(sum.depletionAge!).toBeLessThan(s.lifeExp)
  })
})
