import { describe, it, expect } from 'vitest'
import { calc, defaultState } from '../../../lib/calc'
import { compoundGrowthSplit, compoundWedgeOption } from './compoundWedge'
import i18n from '../../../i18n'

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

describe('compoundWedgeOption', () => {
  // Retire early with a big draw so the pot depletes well before life expectancy.
  for (const realMode of [false, true]) {
    it(`contributions never stack above the total in drawdown (realMode=${realMode})`, () => {
      const s = defaultState('cz')
      s.realMode = realMode
      s.retireAge = 50
      const picked = calc.pick(s, calc.summary(s))
      const opt = compoundWedgeOption(s, picked, i18n.t)
      const [contrib, growth, total] = (opt.series as { data: number[] }[]).map((x) => x.data)
      const last = picked.series.length - 1
      expect(total[last]).toBeLessThan(contrib[picked.series.findIndex((p) => p.age === 50)])
      for (let i = 0; i < total.length; i++) {
        expect(contrib[i]).toBeLessThanOrEqual(Math.max(0, total[i]) + 1e-6)
        if (picked.series[i].age > s.retireAge) {
          expect(contrib[i] + growth[i]).toBeCloseTo(Math.max(0, total[i]), 6)
        }
      }
    })
  }

  it('legend-bearing series state their colour (no theme-palette legend icons)', () => {
    const s = defaultState('cz')
    const opt = compoundWedgeOption(s, calc.pick(s, calc.summary(s)), i18n.t)
    const named = (opt.series as { name?: string; itemStyle?: { color?: string } }[]).filter(
      (x) => x.name,
    )
    expect(named.length).toBe(3)
    for (const x of named) expect(x.itemStyle?.color).toMatch(/^#/)
  })
})
