import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import {
  waterfallModel,
  waterfallSign,
  type WaterfallModel,
  type WaterfallRowId,
} from './incomeWaterfall'

const modelFor = (realMode: boolean) => {
  const state = defaultState('cz')
  state.realMode = realMode
  const summary = calc.summary(state)
  return { state, summary, model: waterfallModel(state, summary) }
}

const values = (m: WaterfallModel) =>
  Object.fromEntries(m.rows.map((r) => [r.id, r.value])) as Record<WaterfallRowId, number>

describe('waterfallModel', () => {
  it('walks gross → tax → net → state pension → total', () => {
    const { model } = modelFor(false)
    expect(model.rows.map((r) => r.id)).toEqual(['gross', 'tax', 'net', 'statePension', 'total'])
    const v = values(model)
    expect(v.gross - v.tax).toBeCloseTo(v.net, 6)
    expect(v.net + v.statePension).toBeCloseTo(v.total, 6)
  })

  it('follows real mode', () => {
    const nom = modelFor(false)
    const real = modelFor(true)
    const net = (m: typeof nom.model) => m.rows.find((r) => r.id === 'net')!.value
    expect(net(nom.model)).toBeCloseTo(nom.summary.afterTaxNom, 6)
    expect(net(real.model)).toBeCloseTo(real.summary.afterTaxReal, 6)
    expect(real.model.lifetimeFees).toBe(real.summary.lifetimeFeesReal)
  })

  it('scales bars to the widest row and reports the state-pension share', () => {
    const { model } = modelFor(false)
    expect(Math.max(...model.rows.map((r) => r.barFraction))).toBeCloseTo(1, 9)
    for (const r of model.rows) expect(r.barFraction).toBeLessThanOrEqual(1)
    const v = values(model)
    expect(model.stateShare).toBeCloseTo(v.statePension / v.total, 9)
    expect(model.rows.find((r) => r.id === 'total')!.emphasis).toBe(true)
  })

  it('signs only the subtracted and added rows', () => {
    const { model } = modelFor(false)
    expect(model.rows.map((r) => waterfallSign(r.op))).toEqual(['', '−', '', '+', ''])
  })
})
