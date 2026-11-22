import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { roadmapModel } from './lifeRoadmap'

const modelFor = (mutate?: (s: ReturnType<typeof defaultState>) => void) => {
  const state = defaultState('cz')
  mutate?.(state)
  const summary = calc.summary(state)
  return { state, summary, model: roadmapModel(state, summary, calc.pick(state, summary)) }
}

describe('roadmapModel', () => {
  it('reads the portfolio and annual draw in the active basis', () => {
    for (const realMode of [false, true]) {
      const { state, summary, model } = modelFor((s) => {
        s.realMode = realMode
      })
      expect(model.portfolio).toBe(realMode ? summary.portfolioReal : summary.portfolioNom)
      expect(model.annualDraw).toBeCloseTo(calc.plannedGrossDrawMonthly(state, summary) * 12, 6)
    }
  })

  it('shows a contribution path when contributions grow with inflation (nominal)', () => {
    const { model } = modelFor((s) => {
      s.realMode = false
      s.scaleContributionsWithInflation = true
    })
    expect(model.invest.kind).toBe('path')
    if (model.invest.kind === 'path') expect(model.invest.last).toBeGreaterThan(model.invest.first)
  })

  it('reads as flat when contributions are not inflation-scaled', () => {
    const { model } = modelFor((s) => {
      s.realMode = false
      s.scaleContributionsWithInflation = false
    })
    expect(model.invest.kind).toBe('flat')
  })

  it('has no contribution caption once the saver is retired', () => {
    const { model } = modelFor((s) => {
      s.currentAge = s.retireAge
    })
    expect(model.invest).toEqual({ kind: 'none' })
  })
})
