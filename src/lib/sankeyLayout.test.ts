import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { getCountry } from './countries'
import { computeSankeyLayout, flowPath, H, PAD, sankeyFlows, W } from './sankeyLayout'

const layoutFor = (countryId: string, mutate?: (s: ReturnType<typeof defaultState>) => void) => {
  const state = defaultState(countryId)
  mutate?.(state)
  return { state, layout: computeSankeyLayout(state, calc.summary(state)) }
}

describe('computeSankeyLayout', () => {
  it('produces positioned, stacked product nodes within the canvas', () => {
    const { layout } = layoutFor('cz')
    expect(layout.products.length).toBeGreaterThan(0)
    let prevBottom = -Infinity
    for (const p of layout.products) {
      expect(p.inflow).toBeGreaterThan(0)
      expect(p.h).toBeGreaterThanOrEqual(8) // MIN_NODE_H floor
      expect(p.y).toBeGreaterThanOrEqual(PAD.top)
      expect(p.y).toBeGreaterThan(prevBottom) // top-to-bottom, no overlap (a gap sits between)
      expect(p.y + p.h).toBeLessThanOrEqual(H - PAD.bottom + 1)
      prevBottom = p.y + p.h
    }
  })

  it('only includes products with a positive inflow', () => {
    const country = getCountry('cz')
    const { layout } = layoutFor('cz', (s) => {
      // zero out every product's own contribution; keep the first one funded
      for (const p of country.products) s.products[p.key].monthly = 0
      s.products[country.products[0].key].monthly = 5000
    })
    // products with no own contribution and no bonus/refund drop out
    const fundedKeys = layout.products.map((p) => p.key)
    expect(fundedKeys).toContain(country.products[0].key)
    for (const p of layout.products) expect(p.inflow).toBeGreaterThan(0)
  })

  it('left-side ribbons reconstruct each product node height (salary + bonus split)', () => {
    const { layout } = layoutFor('cz')
    for (const p of layout.products) {
      const inflow = layout.leftMidFlows
        .filter((f) => f.key === p.key)
        .reduce((a, f) => a + f.h2, 0)
      // every visible product is fed by salary (and maybe bonus) ribbons whose
      // arriving heights tile the node exactly
      expect(inflow).toBeCloseTo(p.h, 6)
    }
  })

  it('bonus ribbons originate from the state-bonus node, salary ribbons from salary', () => {
    // CZ DPS has a state subsidy, so at least one bonus ribbon must exist
    const { layout } = layoutFor('cz')
    const salary = layout.leftMidFlows.filter((f) => f.variant === 'salary')
    const bonus = layout.leftMidFlows.filter((f) => f.variant === 'bonus')
    expect(salary.length).toBeGreaterThan(0)
    expect(bonus.length).toBeGreaterThan(0)
    expect(layout.totalBonus).toBeGreaterThan(0)
    // a bonus ribbon starts at/after the salary node's stacking region
    for (const f of bonus) expect(f.y1).toBeGreaterThanOrEqual(layout.stateBonusNodeY - 1e-6)
  })

  it('connects product mid-column nodes to the income column geometry', () => {
    const { layout } = layoutFor('cz')
    for (const f of layout.midRightFlows) {
      expect(f.x1).toBe(layout.colProductsX + layout.nodeWidth)
      expect(f.x2).toBe(layout.colIncomeX)
    }
    // every mid→right flow targets an existing income node
    const incomeKeys = new Set(layout.incomeNodes.map((n) => n.key))
    for (const f of layout.midRightFlows) expect(incomeKeys.has(f.key)).toBe(true)
  })

  it('splits retirement income by actual draws, not balance share', () => {
    const { state, layout } = layoutFor('cz', (s) => {
      s.realMode = false
    })
    const summary = calc.summary(state)
    const draws = summary.grossDrawsByProductNom
    const totalDraw = Object.values(draws).reduce((a, b) => a + b, 0)
    const productIncome = layout.incomeNodes.filter((n) => n.key !== 'state')
    for (const n of productIncome) {
      const expected = ((draws[n.key] ?? 0) / totalDraw) * summary.afterTaxNom
      expect(n.value).toBeCloseTo(expected, 6)
    }
  })

  it('includes a state-pension income node only when state income is positive', () => {
    const withState = layoutFor('cz').layout
    expect(withState.stateNode).toBeDefined()
    expect(withState.stateNode!.value).toBeGreaterThan(0)

    const noState = layoutFor('cz', (s) => {
      s.statePension = 0
    }).layout
    expect(noState.stateNode).toBeUndefined()
    expect(noState.incomeNodes.every((n) => n.key !== 'state')).toBe(true)
  })

  it('deflates source/income figures in real mode', () => {
    const nom = layoutFor('cz', (s) => {
      s.realMode = false
    }).layout
    const real = layoutFor('cz', (s) => {
      s.realMode = true
    }).layout
    // contributions are start-of-projection money, identical in both modes;
    // retirement income is future money, so real ≤ nominal
    expect(real.totalOwnContrib).toBeCloseTo(nom.totalOwnContrib, 6)
    const nomIncome = nom.incomeNodes.reduce((a, n) => a + n.value, 0)
    const realIncome = real.incomeNodes.reduce((a, n) => a + n.value, 0)
    expect(realIncome).toBeLessThan(nomIncome)
  })
})

describe('flowPath', () => {
  it('returns a closed bezier ribbon path between two stacked nodes', () => {
    const d = flowPath(10, 20, 30, 100, 50, 40)
    expect(d.startsWith('M 10 20')).toBe(true)
    expect(d.trim().endsWith('Z')).toBe(true)
    expect(d).toContain('C') // cubic segments on both edges
  })
})

describe('canvas constants', () => {
  it('exposes a usable vertical band', () => {
    expect(W).toBeGreaterThan(0)
    expect(H - PAD.top - PAD.bottom).toBeGreaterThan(0)
  })
})

describe('sankeyFlows', () => {
  const flowsFor = (countryId: string, mutate?: (s: ReturnType<typeof defaultState>) => void) => {
    const state = defaultState(countryId)
    mutate?.(state)
    const summary = calc.summary(state)
    return { state, summary, flows: sankeyFlows(state, summary) }
  }

  it('splits each product inflow into own + bonus + refund', () => {
    const { flows } = flowsFor('cz')
    expect(flows.products.length).toBeGreaterThan(0)
    for (const p of flows.products) {
      expect(p.inflow).toBeCloseTo(p.own + p.bonus + p.taxRefund, 9)
      expect(p.inflow).toBeGreaterThan(0)
    }
    expect(flows.totalOwnContrib).toBeCloseTo(
      flows.products.reduce((a, p) => a + p.own, 0),
      9,
    )
  })

  it('income sources add up to net draw + state pension', () => {
    const { state, summary, flows } = flowsFor('cz')
    const total = flows.incomes.reduce((a, n) => a + n.value, 0)
    const expected = state.realMode
      ? summary.afterTaxReal + summary.stateReal
      : summary.afterTaxNom + summary.stateNom
    expect(total).toBeCloseTo(expected, 6)
    expect(flows.incomes.at(-1)!.kind).toBe('state')
  })

  it('keeps income from a funded-but-unfed product (mobile used to drop it)', () => {
    const country = getCountry('cz')
    const idle = country.products[0].key
    const { flows } = flowsFor('cz', (s) => {
      s.products[idle].monthly = 0
      s.products[idle].initialBalance = 2_000_000
    })
    // No inflow and no bonus without a contribution → not in the middle column…
    expect(flows.products.some((p) => p.key === idle)).toBe(false)
    // …but its existing balance is still drawn in retirement.
    expect(flows.incomes.some((n) => n.key === idle && n.value > 0)).toBe(true)
  })

  it('is the source for computeSankeyLayout nodes', () => {
    const state = defaultState('cz')
    const summary = calc.summary(state)
    const flows = sankeyFlows(state, summary)
    const layout = computeSankeyLayout(state, summary)
    expect(layout.products.map((p) => [p.key, p.inflow])).toEqual(
      flows.products.map((p) => [p.key, p.inflow]),
    )
    expect(layout.incomeNodes.map((n) => [n.key, n.value])).toEqual(
      flows.incomes.map((n) => [n.key, n.value]),
    )
  })
})
