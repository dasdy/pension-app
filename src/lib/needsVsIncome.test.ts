import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { needsVsIncome } from './needsVsIncome'

describe('needsVsIncome', () => {
  it('income covers a tiny need (surplus, ratio > 1)', () => {
    const s = defaultState('cz')
    s.realMode = true
    s.fiTargetMode = 'lean'
    s.necessaryExpenses = 1 // essentially nothing to cover
    const summary = calc.summary(s)
    const r = needsVsIncome(s, summary)
    expect(r.income).toBeGreaterThan(r.need)
    expect(r.surplus).toBeCloseTo(r.income - r.need, 6)
    expect(r.coverageRatio).toBeGreaterThan(1)
    expect(r.coversNeed).toBe(true)
    expect(r.basis).toBe('lean')
  })

  it('flags a shortfall when the need exceeds projected income', () => {
    const s = defaultState('cz')
    s.realMode = true
    s.fiTargetMode = 'lean'
    s.necessaryExpenses = 10_000_000 // unreachable need
    const summary = calc.summary(s)
    const r = needsVsIncome(s, summary)
    expect(r.coversNeed).toBe(false)
    expect(r.surplus).toBeLessThan(0)
    expect(r.coverageRatio).toBeLessThan(1)
  })

  it('uses the active money mode: nominal need/income exceed real (positive inflation)', () => {
    const real = (() => {
      const s = defaultState('cz')
      s.realMode = true
      return needsVsIncome(s, calc.summary(s))
    })()
    const nominal = (() => {
      const s = defaultState('cz')
      s.realMode = false
      return needsVsIncome(s, calc.summary(s))
    })()
    // CZ has positive inflation, so the nominal need is the today's-money need escalated
    // to the retirement date, and nominal income is the future-money draw — both larger.
    expect(nominal.need).toBeGreaterThan(real.need)
    expect(nominal.income).toBeGreaterThan(real.income)
  })

  it('need follows fiTargetMode: lifestyle (take-home) differs from lean (necessary only)', () => {
    const lean = (() => {
      const s = defaultState('cz')
      s.realMode = true
      s.fiTargetMode = 'lean'
      return needsVsIncome(s, calc.summary(s)).need
    })()
    const lifestyle = (() => {
      const s = defaultState('cz')
      s.realMode = true
      s.fiTargetMode = 'lifestyle'
      return needsVsIncome(s, calc.summary(s)).need
    })()
    expect(lean).not.toBeCloseTo(lifestyle, 0)
    // Both bases match calc.spendTargetMonthly exactly in real mode (no escalation).
    const sLean = defaultState('cz')
    sLean.fiTargetMode = 'lean'
    expect(lean).toBeCloseTo(calc.spendTargetMonthly(sLean), 6)
  })

  it('no need to cover ⇒ coverageRatio 0 and coversNeed true', () => {
    const s = defaultState('cz')
    s.realMode = true
    s.fiTargetMode = 'lean'
    s.necessaryExpenses = 0
    const r = needsVsIncome(s, calc.summary(s))
    expect(r.need).toBe(0)
    expect(r.coverageRatio).toBe(0)
    expect(r.coversNeed).toBe(true)
  })
})
