import { describe, expect, it } from 'vitest'
import { calc, defaultState } from '../../../lib/calc'
import { getCountry } from '../../../lib/countries'
import { drawSourceOption } from './drawSource'
import i18n from '../../../i18n'
import { tMsg } from '../../../i18n/msg'

interface LineSeries {
  name?: string
  data?: number[]
}

describe('drawSourceOption', () => {
  it('plots one stacked series per product over the drawdown ages only', () => {
    const state = defaultState('cz')
    const picked = calc.pick(state, calc.summary(state))
    const opt = drawSourceOption(state, picked, i18n.t)
    const series = opt.series as LineSeries[]
    const products = getCountry('cz').products
    expect(series).toHaveLength(products.length)
    expect(series.every((s) => s.data?.every((v) => Number.isFinite(v)))).toBe(true)

    // X-axis spans retirement → lifeExp (drawdown rows), never the accumulation years.
    const xAxis = (Array.isArray(opt.xAxis) ? opt.xAxis[0] : opt.xAxis) as { data?: number[] }
    const ages = xAxis.data ?? []
    expect(Math.min(...ages)).toBe(state.retireAge)
    expect(Math.max(...ages)).toBe(state.lifeExp)
  })

  it('under taxableFirst the early-year source mix is not proportional to retirement balances', () => {
    // Two wrappers, taxed one drained first: in year 1 of retirement the draw-source split
    // departs from the retirement-day balance split (which the FV pie would show).
    const state = defaultState('cz')
    state.currentAge = 60
    state.retireAge = 60
    state.lifeExp = 80
    state.inflation = 0
    state.modelInflationVolatility = false
    state.withdrawalStrategy = 'taxableFirst'
    for (const k of Object.keys(state.products)) {
      state.products[k].monthly = 0
      state.products[k].initialBalance = 0
      state.products[k].returnRate = 0
      state.products[k].feesAnnual = 0
      state.products[k].returnModel = 'simple'
    }
    state.products['dip'].initialBalance = 600_000 // 60% of the pot at retirement
    state.products['deposits'].initialBalance = 400_000 // 40%, drained first

    const picked = calc.pick(state, calc.summary(state))
    const opt = drawSourceOption(state, picked, i18n.t)
    const series = opt.series as LineSeries[]
    const byName = (n: string) => series.find((s) => s.name === n)!
    const products = getCountry('cz').products
    const depositsName = tMsg(i18n.t, products.find((p) => p.key === 'deposits')!.shortNameKey)

    // Year-1 draw comes entirely from the taxed wrapper (≈40% of the pot) even though it is only
    // 40% of the balance — i.e. the source mix is NOT the balance mix.
    const depositsYr1 = byName(depositsName).data?.[0] ?? 0
    const totalYr1 = series.reduce((a, s) => a + (s.data?.[0] ?? 0), 0)
    expect(totalYr1).toBeGreaterThan(0)
    expect(depositsYr1 / totalYr1).toBeCloseTo(1, 2)
  })

  it('deflates draws in real mode', () => {
    const nominal = defaultState('cz')
    nominal.realMode = false
    const real = defaultState('cz')
    real.realMode = true
    const nomOpt = drawSourceOption(nominal, calc.pick(nominal, calc.summary(nominal)), i18n.t)
    const realOpt = drawSourceOption(real, calc.pick(real, calc.summary(real)), i18n.t)
    const sumLast = (opt: typeof nomOpt) =>
      (opt.series as LineSeries[]).reduce((a, s) => a + (s.data?.[0] ?? 0), 0)
    // Year-1 draw in today's money is smaller than the future-money figure (CZ inflation > 0).
    expect(sumLast(realOpt)).toBeGreaterThan(0)
    expect(sumLast(realOpt)).toBeLessThan(sumLast(nomOpt))
  })
})
