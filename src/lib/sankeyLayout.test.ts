import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { COUNTRIES, getCountry } from './countries'
import {
  computeSankeyLayout,
  flowPath,
  H,
  LABEL_SLOT_H,
  PAD,
  SANKEY_MIN_W,
  sankeyColumns,
  sankeyFlows,
  stackColumn,
  W,
} from './sankeyLayout'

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

describe('label room (handoff 08 § Sankey labels)', () => {
  // Each node's two-line label is drawn from its top edge down, so labels can't collide as long
  // as consecutive node tops are LABEL_SLOT_H apart and the last label ends inside the plot.
  const expectLabelRoom = (nodes: { y: number; h: number }[], where: string) => {
    for (let i = 1; i < nodes.length; i++) {
      expect(nodes[i].y - nodes[i - 1].y, `${where}: label ${i} too close`).toBeGreaterThanOrEqual(
        LABEL_SLOT_H - 1e-6,
      )
      // …and nodes still never overlap.
      expect(nodes[i].y, `${where}: node ${i} overlaps`).toBeGreaterThan(
        nodes[i - 1].y + nodes[i - 1].h,
      )
    }
    const last = nodes.at(-1)
    if (last) {
      const bottom = Math.max(last.y + last.h, last.y + LABEL_SLOT_H)
      expect(bottom, `${where}: column overflows`).toBeLessThanOrEqual(H - PAD.bottom + 1e-6)
    }
  }

  for (const c of COUNTRIES) {
    it(`${c.id}: products and income labels never share a slot`, () => {
      for (const realMode of [true, false]) {
        const { layout } = layoutFor(c.id, (s) => {
          s.realMode = realMode
        })
        expectLabelRoom(layout.products, `${c.id} products`)
        expectLabelRoom(layout.incomeNodes, `${c.id} income`)
      }
    })
  }

  it('cz: the many small income nodes the critique saw overlapping get their own slots', () => {
    const { layout } = layoutFor('cz')
    expect(layout.incomeNodes.length).toBeGreaterThanOrEqual(6)
    expect(layout.incomeNodes.filter((n) => n.h < LABEL_SLOT_H).length).toBeGreaterThan(2)
    expectLabelRoom(layout.incomeNodes, 'cz income')
  })
})

describe('viewBox width (handoff 08 follow-up: text stays at 12px)', () => {
  it('keeps the original geometry at the full width', () => {
    expect(sankeyColumns(W)).toEqual({ width: W, salaryX: 210, productsX: 560, incomeX: 960 })
  })

  it('clamps the width to [SANKEY_MIN_W, W]', () => {
    expect(sankeyColumns(4000).width).toBe(W)
    expect(sankeyColumns(300).width).toBe(SANKEY_MIN_W)
  })

  for (const width of [SANKEY_MIN_W, 963, W]) {
    it(`leaves label room between the columns at ${width} units`, () => {
      const c = sankeyColumns(width)
      // salary labels are right-aligned left of the salary node (~180 units in uk)
      expect(c.salaryX).toBeGreaterThanOrEqual(200)
      // salary → product ribbons
      expect(c.productsX - (c.salaryX + 18)).toBeGreaterThanOrEqual(120 - 1e-6)
      // product labels and the "automatic →" caption
      expect(c.incomeX - c.productsX).toBeGreaterThanOrEqual(330 - 1e-6)
      // income labels right of the income node
      expect(c.width - c.incomeX).toBeGreaterThanOrEqual(220)
    })

    it(`every country stacks its nodes and ribbons inside ${width} units`, () => {
      for (const country of COUNTRIES) {
        const state = defaultState(country.id)
        const layout = computeSankeyLayout(state, calc.summary(state), width)
        expect(layout.width).toBe(Math.min(W, Math.max(SANKEY_MIN_W, width)))
        for (const f of [...layout.leftMidFlows, ...layout.midRightFlows]) {
          expect(f.x1).toBeGreaterThanOrEqual(0)
          expect(f.x2).toBeLessThanOrEqual(layout.width)
          expect(f.x2).toBeGreaterThan(f.x1)
        }
      }
    })
  }
})

describe('stackColumn', () => {
  const usable = H - PAD.top - PAD.bottom

  it('keeps node heights proportional to value', () => {
    const slots = stackColumn([500, 100, 40, 10], PAD.top, usable)
    expect(slots[0].h / slots[1].h).toBeCloseTo(5, 6)
    expect(slots[1].h / slots[2].h).toBeCloseTo(2.5, 6)
  })

  it('uses the plain 10-unit gap when every node is taller than a label', () => {
    const slots = stackColumn([100, 100], PAD.top, usable)
    expect(slots[1].y - (slots[0].y + slots[0].h)).toBeCloseTo(10, 6)
    expect(slots[1].y + slots[1].h).toBeCloseTo(PAD.top + usable, 3)
  })

  it('gives a tiny node a full label slot and still fills the column', () => {
    const slots = stackColumn([1000, 1, 1, 1], PAD.top, usable)
    for (let i = 1; i < slots.length; i++)
      expect(slots[i].y - slots[i - 1].y).toBeGreaterThanOrEqual(LABEL_SLOT_H - 1e-6)
    const last = slots.at(-1)!
    expect(last.y + Math.max(last.h, LABEL_SLOT_H)).toBeCloseTo(PAD.top + usable, 3)
    expect(slots[1].h).toBe(8) // MIN_NODE_H floor
  })

  it('returns nothing for an empty column', () => {
    expect(stackColumn([], PAD.top, usable)).toEqual([])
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
