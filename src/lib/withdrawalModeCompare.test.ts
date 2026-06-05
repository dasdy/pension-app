import { describe, expect, it } from 'vitest'
import { defaultState } from './calc'
import { compareWithdrawalModes, WITHDRAWAL_MODES } from './withdrawalModeCompare'

describe('compareWithdrawalModes', () => {
  it('returns one row per withdrawal sizing mode in order', () => {
    const rows = compareWithdrawalModes(defaultState('cz'))
    expect(rows.map((r) => r.mode)).toEqual(WITHDRAWAL_MODES)
  })

  it('amortized depletes the pot by lifeExp; the two modes size income differently', () => {
    // Amortized is a PMT that lands the real pot on zero exactly at lifeExp, so its depletion age
    // is null (lasts to lifeExp by construction). A fixed rate sizes income independently, so the
    // two after-tax incomes must not coincide on a non-degenerate plan.
    const s = defaultState('cz')
    s.withdrawalRate = 0.04
    const rows = compareWithdrawalModes(s)
    const amortized = rows.find((r) => r.mode === 'amortized')!
    const fixed = rows.find((r) => r.mode === 'fixedRate')!
    expect(amortized.depletionAge).toBeNull()
    expect(Math.abs(amortized.afterTaxReal - fixed.afterTaxReal)).toBeGreaterThan(1)
  })

  it('reports real figures no larger than nominal for each row', () => {
    const rows = compareWithdrawalModes(defaultState('cz'))
    for (const r of rows) {
      expect(r.afterTaxReal).toBeLessThanOrEqual(r.afterTaxNom + 1e-6)
      expect(r.lifetimeWithdrawalTaxReal).toBeLessThanOrEqual(r.lifetimeWithdrawalTaxNom + 1e-6)
    }
  })
})
