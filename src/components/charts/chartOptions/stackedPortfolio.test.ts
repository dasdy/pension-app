import { describe, expect, it } from 'vitest'
import { calc, defaultState } from '../../../lib/calc'
import { stackedPortfolioOption } from './stackedPortfolio'
import i18n from '../../../i18n'

interface LineSeries {
  name?: string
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
    const invest = series.find((s) => s.name === 'Invested (avg/mo)')
    const salary = series.find((s) => s.name === 'Gross salary')
    expect(invest?.data?.[retireIdx]).not.toBeNull()
    expect(salary?.data?.[retireIdx]).not.toBeNull()

    const lastIdx = picked.series.length - 1
    expect(invest?.data?.[lastIdx]).toBeNull()
    expect(salary?.data?.[lastIdx]).toBeNull()
  })
})
