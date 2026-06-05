import { describe, it, expect } from 'vitest'
import { calc, defaultState } from '../../../lib/calc'
import { compoundGrowthSplit } from './compoundWedge'

function splitFor(state: ReturnType<typeof defaultState>) {
  const summary = calc.summary(state)
  const picked = calc.pick(state, summary)
  return compoundGrowthSplit(state, picked)
}

describe('compoundGrowthSplit', () => {
  it('contributions + growth reconstruct the pot, growthPct in [0,100]', () => {
    const split = splitFor(defaultState('cz'))
    expect(split.total).toBeGreaterThan(0)
    expect(split.contributions + split.growth).toBeCloseTo(split.total, 6)
    expect(split.growthPct).toBeGreaterThanOrEqual(0)
    expect(split.growthPct).toBeLessThanOrEqual(100)
    expect(split.growthPct).toBeCloseTo((split.growth / split.total) * 100, 6)
  })

  it('a long horizon with strong returns is majority growth', () => {
    const s = defaultState('cz')
    s.currentAge = 25
    s.retireAge = 65
    for (const p of Object.values(s.products)) {
      p.returnRate = 0.08
    }
    const split = splitFor(s)
    expect(split.growthPct).toBeGreaterThan(50)
  })

  it('is real-mode aware (today’s money pot is smaller than nominal)', () => {
    const nominal = splitFor({ ...defaultState('cz'), realMode: false })
    const real = splitFor({ ...defaultState('cz'), realMode: true })
    expect(real.total).toBeLessThan(nominal.total)
    expect(real.total).toBeGreaterThan(0)
  })
})
