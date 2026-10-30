import { describe, expect, it } from 'vitest'
import i18n from '../../i18n'
import { tMsg } from '../../i18n/msg'
import type { ContractorMode } from './types'
import { pl } from './pl'

const modeByKey = (key: string) => pl.contractor!.modes.find((m) => m.key === key)!
/** Resolve the (possibly revenue-dependent) note against the en catalog. */
const noteAt = (note: ContractorMode['breakdownNote'], gross: number) =>
  tMsg(i18n.t, typeof note === 'function' ? note(gross) : note)

describe('PL JDG ryczałt 12%', () => {
  const mode = modeByKey('ryczalt-12')

  it('exposes auto-banded breakdown note', () => {
    expect(typeof mode.breakdownNote).toBe('function')
  })

  it('band 1 at ≤ 60 000 zł/yr', () => {
    // 5000 × 12 = 60 000 (cap of band 1, inclusive)
    const net = mode.netSalary(5_000)
    // PIT 600 + ZUS 1600 + health 376 = 2576 deducted → 2424
    expect(net).toBeCloseTo(2_424, 0)
    expect(noteAt(mode.breakdownNote, 5_000)).toContain('band 1')
  })

  it('band 2 between 60 000 and 300 000 zł/yr', () => {
    // 20 000 × 12 = 240 000
    const net = mode.netSalary(20_000)
    // PIT 2400 + ZUS 1600 + health 626 = 4626 → 15 374
    expect(net).toBeCloseTo(15_374, 0)
    expect(noteAt(mode.breakdownNote, 20_000)).toContain('band 2')
  })

  it('band 3 above 300 000 zł/yr', () => {
    // 30 000 × 12 = 360 000
    const net = mode.netSalary(30_000)
    // PIT 3600 + ZUS 1600 + health 1128 = 6328 → 23 672
    expect(net).toBeCloseTo(23_672, 0)
    expect(noteAt(mode.breakdownNote, 30_000)).toContain('band 3')
  })

  it('returns 0 for zero revenue', () => {
    expect(mode.netSalary(0)).toBe(0)
  })
})

describe('PL JDG podatek liniowy 19%', () => {
  const mode = modeByKey('liniowy-19')

  it('applies 19% on 90% of revenue and the 314 zł health floor at low income', () => {
    // 5000 × 0.9 = 4500 profit → PIT 855 + ZUS 1600 + health max(314, 220.5) = 314 → net 2231
    const net = mode.netSalary(5_000)
    expect(net).toBeCloseTo(2_231, 0)
  })

  it('switches health to 4.9% of profit once it exceeds the floor', () => {
    // 10000 × 0.9 = 9000 profit → health 9000 × 0.049 = 441 (> 314)
    // PIT 1710 + ZUS 1600 + health 441 = 3751 → net 6249
    const net = mode.netSalary(10_000)
    expect(net).toBeCloseTo(6_249, 0)
  })

  it('breakdown note is static, not a function of revenue', () => {
    expect(typeof mode.breakdownNote).not.toBe('function')
  })
})

describe('PL JDG zasady ogólne (12% / 32% scale)', () => {
  const mode = modeByKey('skala-12-32')

  it('uses the 12% band below the 10 000/mo ceiling', () => {
    // 10000 × 0.9 = 9000 profit → PIT 9000 × 0.12 = 1080, less 300 credit = 780
    // ZUS 1600, health max(314, 810) = 810 → net 6810
    const net = mode.netSalary(10_000)
    expect(net).toBeCloseTo(6_810, 0)
  })

  it('crosses into the 32% band above the ceiling', () => {
    // 20000 × 0.9 = 18000 profit
    // PIT: 10000 × 0.12 + 8000 × 0.32 = 3760, less 300 credit = 3460
    // ZUS 1600, health 18000 × 0.09 = 1620 → net 13 320
    const net = mode.netSalary(20_000)
    expect(net).toBeCloseTo(13_320, 0)
  })
})
