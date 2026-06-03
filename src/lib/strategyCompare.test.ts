import { describe, expect, it } from 'vitest'
import { defaultState } from './calc'
import { compareWithdrawalStrategies, WITHDRAWAL_STRATEGIES } from './strategyCompare'

describe('compareWithdrawalStrategies', () => {
  it('returns one row per withdrawal strategy in order', () => {
    const rows = compareWithdrawalStrategies(defaultState('cz'))
    expect(rows.map((r) => r.strategy)).toEqual(WITHDRAWAL_STRATEGIES)
  })

  it('different sequencing produces a different lifetime tax bill', () => {
    // CZ has differently-taxed wrappers, so the draining order genuinely shifts
    // how much withdrawal tax is paid — the table must not be degenerate.
    const s = defaultState('cz')
    s.inflation = 0.05
    const rows = compareWithdrawalStrategies(s)
    const proRata = rows.find((r) => r.strategy === 'proRata')!
    const taxableFirst = rows.find((r) => r.strategy === 'taxableFirst')!
    expect(
      Math.abs(proRata.lifetimeWithdrawalTaxNom - taxableFirst.lifetimeWithdrawalTaxNom),
    ).toBeGreaterThan(1)
  })

  it('reports real figures no larger than nominal for each row', () => {
    const rows = compareWithdrawalStrategies(defaultState('cz'))
    for (const r of rows) {
      expect(r.afterTaxReal).toBeLessThanOrEqual(r.afterTaxNom + 1e-6)
      expect(r.lifetimeWithdrawalTaxReal).toBeLessThanOrEqual(r.lifetimeWithdrawalTaxNom + 1e-6)
    }
  })
})
