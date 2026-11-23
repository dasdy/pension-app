import { describe, expect, it } from 'vitest'
import {
  coveragePillClass,
  crisisNegligible,
  crisisPillClass,
  growthPillClass,
  planSuccessHeadlineMsg,
  planSuccessReadoutMsg,
  replacementPillClass,
  replacementVerdictLabel,
  successPillClass,
} from './chartVerdicts'
import i18n from '../i18n'
import { tMsg } from '../i18n/msg'

describe('successPillClass', () => {
  it.each([
    [1, 'pill-good'],
    [0.85, 'pill-good'],
    [0.849, 'pill-info'],
    [0.6, 'pill-info'],
    [0.599, 'pill-warn'],
    [0.35, 'pill-warn'],
    [0.349, 'pill-bad'],
    [0, 'pill-bad'],
  ])('rate %p → %s', (rate, expected) => {
    expect(successPillClass(rate)).toBe(expected)
  })
})

describe('growthPillClass', () => {
  it.each([
    [100, 'pill-good'],
    [50, 'pill-good'],
    [49.9, 'pill-info'],
    [25, 'pill-info'],
    [24.9, 'pill-warn'],
    [0, 'pill-warn'],
  ])('growthPct %p → %s', (pct, expected) => {
    expect(growthPillClass(pct)).toBe(expected)
  })
})

describe('crisisNegligible', () => {
  it.each([
    [0, true],
    [0.49, true],
    [0.5, false],
    [10, false],
  ])('dropPp %p → %p', (dropPp, expected) => {
    expect(crisisNegligible(dropPp)).toBe(expected)
  })
})

describe('crisisPillClass', () => {
  it.each([
    [0, 'pill-info'],
    [0.49, 'pill-info'],
    [0.5, 'pill-warn'],
    [9.99, 'pill-warn'],
    [10, 'pill-bad'],
    [30, 'pill-bad'],
  ])('dropPp %p → %s', (dropPp, expected) => {
    expect(crisisPillClass(dropPp)).toBe(expected)
  })
})

describe('replacementPillClass', () => {
  it.each([
    [0, 'pill-bad'],
    [0.39, 'pill-bad'],
    [0.4, 'pill-warn'],
    [0.64, 'pill-warn'],
    [0.65, 'pill-good'],
    [0.84, 'pill-good'],
    [0.85, 'pill-info'],
    [1.2, 'pill-info'],
  ])('ratio %p → %s', (ratio, expected) => {
    expect(replacementPillClass(ratio)).toBe(expected)
  })
})

describe('replacementVerdictLabel', () => {
  it('shares boundaries with replacementPillClass', () => {
    const label = (ratio: number) => tMsg(i18n.t, replacementVerdictLabel(ratio))
    expect(label(0.39)).toMatch(/boost contributions/)
    expect(label(0.4)).toMatch(/room to grow/)
    expect(label(0.65)).toMatch(/most of today's net/)
    expect(label(0.85)).toMatch(/replaces today's net/)
  })
})

describe('coveragePillClass', () => {
  it.each([
    [0, 'pill-bad'],
    [0.99, 'pill-bad'],
    [1, 'pill-good'],
    [1.19, 'pill-good'],
    [1.2, 'pill-info'],
    [2, 'pill-info'],
  ])('coverage %p → %s', (ratio, expected) => {
    expect(coveragePillClass(ratio)).toBe(expected)
  })
})

describe('planSuccessHeadlineMsg', () => {
  type Args = Parameters<typeof planSuccessHeadlineMsg>[0]
  const base: Args = {
    pct: 63,
    paths: 1000,
    lifeExp: 80,
    medianDepletionAge: null,
    statePension: null,
  }
  const text = (p: Partial<Args>) => tMsg(i18n.t, planSuccessHeadlineMsg({ ...base, ...p }))

  it('states the survival share and frames the figures below as the assumed-returns path', () => {
    expect(text({})).toBe(
      'Your investment pot lasts to age 80 in 63% of 1000 simulated markets. The figures below assume returns match your assumptions every year.',
    )
  })

  it('adds the state-pension floor only when there is one', () => {
    expect(text({ statePension: '21 000 Kč' })).toMatch(
      /Your 21 000 Kč\/mo state pension is paid for life either way\./,
    )
    expect(text({ statePension: null })).not.toMatch(/state pension/)
  })

  it('adds the median depletion age when most paths run out', () => {
    expect(text({ pct: 30, medianDepletionAge: 74 })).toMatch(
      /Among the paths that run out, the median age is 74\./,
    )
    expect(text({ pct: 30, medianDepletionAge: 74, statePension: '21 000 Kč' })).toMatch(
      /median age is 74\. Your 21 000 Kč\/mo state pension/,
    )
  })

  it.each([0.1, 0.4, 0.63, 0.9])('copy at %p carries no band tone (the pill does)', (rate) => {
    const pct = Math.round(rate * 100)
    for (const medianDepletionAge of [null, 70]) {
      for (const statePension of [null, '1 000 €']) {
        expect(text({ pct, medianDepletionAge, statePension })).not.toMatch(/\bonly\b|optimistic/i)
      }
    }
  })
})

describe('planSuccessReadoutMsg', () => {
  it('picks the depletion variant from data', () => {
    const p = { pct: 63, paths: 1000, lifeExp: 80 }
    expect(tMsg(i18n.t, planSuccessReadoutMsg({ ...p, medianDepletionAge: null }))).toBe(
      'Portfolio lasts to age 80 in 63% of 1000 simulated paths.',
    )
    expect(tMsg(i18n.t, planSuccessReadoutMsg({ ...p, pct: 30, medianDepletionAge: 72 }))).toBe(
      'Portfolio lasts to age 80 in 30% of 1000 simulated paths. Among the paths that run out, the median age is 72.',
    )
  })
})
