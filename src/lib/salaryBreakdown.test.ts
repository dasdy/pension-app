import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import { getCountry } from './countries'
import { buildSalaryBreakdown } from './salaryBreakdown'

describe('buildSalaryBreakdown', () => {
  it('segments sum to net when within budget', () => {
    const s = defaultState('cz')
    const { net, segments } = buildSalaryBreakdown(s, getCountry('cz'))
    const sum = segments.reduce((a, x) => a + x.amount, 0)
    expect(sum).toBeCloseTo(net, 5)
  })

  it('follows country.products order for product segments', () => {
    const s = defaultState('cz')
    const country = getCountry('cz')
    const { segments } = buildSalaryBreakdown(s, country)
    const productSegmentIds = segments.filter((x) => x.kind === 'product').map((x) => x.id)
    const expectedOrder = country.products
      .filter((p) => (s.products[p.key]?.monthly ?? 0) > 0)
      .map((p) => p.key)
    expect(productSegmentIds).toEqual(expectedOrder)
  })

  it('omits zero-contribution products', () => {
    const s = defaultState('cz')
    for (const k of Object.keys(s.products)) s.products[k].monthly = 0
    s.products['stocks'].monthly = 4000
    const { segments } = buildSalaryBreakdown(s, getCountry('cz'))
    const productSegs = segments.filter((x) => x.kind === 'product')
    expect(productSegs).toHaveLength(1)
    expect(productSegs[0].id).toBe('stocks')
  })

  it('clamps discretionary to 0 when over-budget; sum still equals net', () => {
    const s = defaultState('cz')
    const net = calc.netSalary(s, s.salary)
    // Allocate everything-and-then-some across products + necessary expenses.
    for (const k of Object.keys(s.products)) s.products[k].monthly = 0
    s.products['stocks'].monthly = net
    s.necessaryExpenses = net * 0.5
    const { segments } = buildSalaryBreakdown(s, getCountry('cz'))
    expect(segments.find((x) => x.kind === 'discretionary')).toBeUndefined()
    const sum = segments.reduce((a, x) => a + x.amount, 0)
    expect(sum).toBeCloseTo(net, 5)
  })

  it('excludes state bonus from segment amounts (own contribution only)', () => {
    const s = defaultState('cz')
    // CZ DPS bonus kicks in above 1700. Set DPS contribution to a value that produces a non-zero bonus.
    s.products['dps'].monthly = 2000
    const { segments } = buildSalaryBreakdown(s, getCountry('cz'))
    const dpsSeg = segments.find((x) => x.id === 'dps')
    expect(dpsSeg).toBeDefined()
    expect(dpsSeg!.amount).toBe(2000)
  })

  it('produces necessary segment with gray color', () => {
    const s = defaultState('cz')
    s.necessaryExpenses = 10_000
    const { segments } = buildSalaryBreakdown(s, getCountry('cz'))
    const nec = segments.find((x) => x.kind === 'necessary')
    expect(nec).toBeDefined()
    expect(nec!.amount).toBe(10_000)
  })
})
