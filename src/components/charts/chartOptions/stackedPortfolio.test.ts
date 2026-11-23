import { describe, expect, it } from 'vitest'
import { calc, defaultState } from '../../../lib/calc'
import { stackedPortfolioOption } from './stackedPortfolio'
import { COUNTRIES, getCountry } from '../../../lib/countries'
import i18n from '../../../i18n'

interface LineSeries {
  id?: string
  data?: (number | null)[]
}

describe('stackedPortfolioOption', () => {
  it('extends salary and investment overlay lines to retirement age', () => {
    const state = defaultState('cz')
    state.retireAge = 55
    const picked = calc.pick(state, calc.summary(state))
    const opt = stackedPortfolioOption(state, picked, i18n.t)
    const retireIdx = picked.series.findIndex((pt) => pt.age === state.retireAge)
    expect(retireIdx).toBeGreaterThanOrEqual(0)

    const series = opt.series as LineSeries[]
    const invest = series.find((s) => s.id === 'invested')
    const salary = series.find((s) => s.id === 'salary')
    expect(invest?.data?.[retireIdx]).not.toBeNull()
    expect(salary?.data?.[retireIdx]).not.toBeNull()

    const lastIdx = picked.series.length - 1
    expect(invest?.data?.[lastIdx]).toBeNull()
    expect(salary?.data?.[lastIdx]).toBeNull()
  })
})

interface ValueAxis {
  name?: string
  alignTicks?: boolean
  position?: string
  axisLabel?: { formatter?: (v: number) => string }
}

describe('stackedPortfolioOption dual axis (handoff 08)', () => {
  const state = defaultState('cz')
  const opt = stackedPortfolioOption(state, calc.pick(state, calc.summary(state)), i18n.t)
  const [left, right] = opt.yAxis as ValueAxis[]

  it('names both axes so the salary line is not read against the balance scale', () => {
    expect(left.name).toBe('Balance (Kč)')
    expect(right.name).toBe('Monthly (Kč)')
    expect(right.position).toBe('right')
  })

  it('marks every right-hand tick as a monthly amount', () => {
    expect(right.axisLabel?.formatter?.(60000)).toBe('60\u00a0k/mo') // cs-CZ number format
    expect(left.axisLabel?.formatter?.(2_000_000)).not.toContain('/mo')
  })

  it('aligns the right ticks to the shared gridlines', () => {
    expect(left.alignTicks).toBe(true)
    expect(right.alignTicks).toBe(true)
  })
})

describe('stackedPortfolioOption overlay colours', () => {
  it.each(COUNTRIES.map((c) => c.id))(
    '%s: the salary and invested lines never share a product accent',
    (id) => {
      const state = defaultState(id)
      const opt = stackedPortfolioOption(state, calc.pick(state, calc.summary(state)), i18n.t)
      const series = opt.series as (LineSeries & { color?: string })[]
      const accents = new Set(getCountry(id).products.map((p) => p.accent.toLowerCase()))
      for (const sid of ['salary', 'invested']) {
        const color = series.find((s) => s.id === sid)?.color?.toLowerCase()
        expect(color, sid).toBeDefined()
        expect(accents.has(color!), `${sid} line is ${color}, a product accent`).toBe(false)
      }
    },
  )
})
