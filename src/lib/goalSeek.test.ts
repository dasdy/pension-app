import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { requiredMonthlyContribution } from './goalSeek'

function currentIncome(state = defaultState('uk')) {
  return calc.retirementIncomeForRatio(state, calc.summary(state))
}

describe('requiredMonthlyContribution', () => {
  it('recovers ~the current contribution when the target is what the plan already delivers', () => {
    const s = defaultState('uk')
    const target = currentIncome(s)
    const baseTotal = Object.values(s.products).reduce((a, p) => a + p.monthly, 0)
    const res = requiredMonthlyContribution(s, target)
    expect(res.reachable).toBe(true)
    // Solving for the income current contributions produce recovers that contribution.
    expect(res.totalMonthly).toBeGreaterThan(baseTotal * 0.95)
    expect(res.totalMonthly).toBeLessThan(baseTotal * 1.05)
  })

  it('returns 0 when state pension alone already exceeds the target', () => {
    const s = defaultState('uk')
    // Income with zero contributions is just the state pension.
    const zeroed = {
      ...s,
      products: Object.fromEntries(
        Object.entries(s.products).map(([k, p]) => [k, { ...p, monthly: 0 }]),
      ),
    }
    const statePensionIncome = calc.retirementIncomeForRatio(zeroed, calc.summary(zeroed))
    const res = requiredMonthlyContribution(s, statePensionIncome * 0.5)
    expect(res).toEqual({ totalMonthly: 0, reachable: true })
  })

  it('requires a larger contribution for a higher target than the plan currently hits', () => {
    const s = defaultState('uk')
    const target = currentIncome(s) * 1.5
    const res = requiredMonthlyContribution(s, target)
    expect(res.reachable).toBe(true)
    const baseTotal = Object.values(s.products).reduce((a, p) => a + p.monthly, 0)
    expect(res.totalMonthly).toBeGreaterThan(baseTotal)
  })

  it('is monotonic: a higher target needs at least as much contribution', () => {
    const s = defaultState('uk')
    const lo = requiredMonthlyContribution(s, currentIncome(s) * 1.3).totalMonthly
    const hi = requiredMonthlyContribution(s, currentIncome(s) * 1.8).totalMonthly
    expect(hi).toBeGreaterThanOrEqual(lo)
  })

  it('flags an absurd target as not reachable', () => {
    const s = defaultState('uk')
    const res = requiredMonthlyContribution(s, currentIncome(s) * 1000)
    expect(res.reachable).toBe(false)
  })

  it('solves on an absolute amount when current contributions are zero', () => {
    const s = defaultState('uk')
    for (const k of Object.keys(s.products)) s.products[k] = { ...s.products[k], monthly: 0 }
    const target = currentIncome(s) + Math.max(500, currentIncome(s) * 0.5)
    const res = requiredMonthlyContribution(s, target)
    expect(res.reachable).toBe(true)
    expect(res.totalMonthly).toBeGreaterThan(0)
  })
})
