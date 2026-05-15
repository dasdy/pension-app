import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'

describe('calc', () => {
  it('computes net salary for typical gross', () => {
    const net = calc.netSalary(58000)
    expect(net).toBeGreaterThan(40000)
    expect(net).toBeLessThan(58000)
  })

  it('returns zero net for zero gross', () => {
    expect(calc.netSalary(0)).toBe(0)
  })

  it('applies DPS state bonus above 1700', () => {
    expect(calc.dpsStateBonus(1600)).toBe(0)
    expect(calc.dpsStateBonus(1700)).toBe(0)
    expect(calc.dpsStateBonus(2000)).toBeGreaterThan(0)
    expect(calc.dpsStateBonus(2000)).toBeLessThanOrEqual(340)
  })

  it('caps savings state bonus', () => {
    expect(calc.savingsStateBonus(1000)).toBe(100)
    expect(calc.savingsStateBonus(2000)).toBe(167)
  })

  it('setInvestmentRate applies default mix when zero', () => {
    const s = defaultState()
    for (const k of Object.keys(s.products) as (keyof typeof s.products)[]) {
      s.products[k].monthly = 0
    }
    calc.setInvestmentRate(s, 0.2)
    const total = calc.totalMonthlyContrib(s)
    expect(total).toBeGreaterThan(0)
  })

  it('setInvestmentRate scales proportionally', () => {
    const s = defaultState()
    const before = { ...s.products.stocks, monthly: s.products.stocks.monthly }
    const ratioBefore = s.products.dip.monthly / s.products.stocks.monthly
    calc.setInvestmentRate(s, 0.3)
    const ratioAfter = s.products.dip.monthly / s.products.stocks.monthly
    expect(s.products.stocks.monthly).not.toBe(before.monthly)
    expect(ratioAfter).toBeCloseTo(ratioBefore, 1)
  })

  it('simulate produces correct number of years', () => {
    const s = defaultState()
    const { series } = calc.simulate(s)
    expect(series.length).toBe(s.lifeExp - s.currentAge + 1)
    expect(series[0].age).toBe(s.currentAge)
    expect(series[series.length - 1].age).toBe(s.lifeExp)
  })

  it('drawdown depletes the portfolio by life expectancy (no late rebound)', () => {
    const s = defaultState()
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
    const s = defaultState()
    s.realMode = true
    const sum = calc.summary(s)
    const picked = calc.pick(s, sum)
    expect(picked.portfolio).toBeLessThan(sum.portfolioNom)
    expect(picked.state).toBe(s.statePension)
  })

  it('pick uses nominal in future mode', () => {
    const s = defaultState()
    s.realMode = false
    const sum = calc.summary(s)
    const picked = calc.pick(s, sum)
    expect(picked.portfolio).toBe(sum.portfolioNom)
    expect(picked.total).toBe(sum.totalMonthlyNom)
  })

  it('holds inflation-linked annualInvested roughly constant in real terms across years', () => {
    const s = defaultState()
    s.scaleContributionsWithInflation = true
    s.realMode = true
    s.inflation = 0.04
    const { series } = calc.simulate(s)
    const acc = series.filter((p) => p.phase === 'accumulation')
    expect(acc.length).toBeGreaterThan(3)
    const first = acc[0]!.annualInvested!
    const mid = acc[Math.floor(acc.length / 2)]!.annualInvested!
    expect(mid).toBeGreaterThan(first)
    const pickedRows = calc.pick(s, calc.summary(s)).series
    const p0 =
      pickedRows.find((pt) => pt.age === acc[0]!.age)!.annualInvested!
    const pMid =
      pickedRows.find((pt) => pt.age === acc[Math.floor(acc.length / 2)]!.age)!.annualInvested!
    expect(pMid / p0).toBeCloseTo(1, 0)
  })

  it('inflation-linked contributions increase portfolio vs flat when enabled', () => {
    const base = defaultState()
    base.scaleContributionsWithInflation = false
    const up = defaultState()
    up.scaleContributionsWithInflation = true
    up.inflation = 0.03
    const nomScale = calc.summary(up).portfolioNom
    const nomFlat = calc.summary(base).portfolioNom
    expect(nomScale).toBeGreaterThan(nomFlat)
  })

  it('replacementRatio uses flat vs escalated net in nominal mode', () => {
    const s = defaultState()
    s.realMode = false
    s.scaleSalaryWithInflation = false
    const sum = calc.summary(s)
    const rFlat = calc.replacementRatio(s, sum)
    const sUp = structuredClone(s)
    sUp.scaleSalaryWithInflation = true
    const rGrow = calc.replacementRatio(sUp, sum)
    expect(rGrow).toBeLessThan(rFlat)
  })
})
