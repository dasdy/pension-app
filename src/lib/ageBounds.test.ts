import { describe, expect, it } from 'vitest'
import { AGE_BOUNDS, ageConflict, ageRange, constrainAges } from './ageBounds'
import { COUNTRIES } from './countries'

const fallback = { currentAge: 30, retireAge: 65, lifeExp: 85 }

describe('constrainAges', () => {
  it('leaves consistent ages untouched', () => {
    expect(constrainAges({ currentAge: 40, retireAge: 65, lifeExp: 90 }, fallback)).toEqual({
      currentAge: 40,
      retireAge: 65,
      lifeExp: 90,
    })
  })

  it('allows retiring now (retireAge === currentAge)', () => {
    const r = constrainAges({ currentAge: 70, retireAge: 70, lifeExp: 90 }, fallback)
    expect(r.retireAge).toBe(70)
  })

  it('holds a retirement age below the current age at the current age', () => {
    // The review's repro: retirement 15 with current age 20.
    expect(constrainAges({ currentAge: 60, retireAge: 55, lifeExp: 85 }, fallback).retireAge).toBe(
      60,
    )
    expect(constrainAges({ currentAge: 20, retireAge: 15, lifeExp: 80 }, fallback).retireAge).toBe(
      AGE_BOUNDS.retireAge.min,
    )
  })

  it('pushes retirement and horizon up when the current age passes them', () => {
    expect(constrainAges({ currentAge: 79, retireAge: 65, lifeExp: 75 }, fallback)).toEqual({
      currentAge: 79,
      retireAge: 79,
      lifeExp: 80,
    })
  })

  it('keeps the horizon at least one year past retirement', () => {
    expect(constrainAges({ currentAge: 30, retireAge: 70, lifeExp: 70 }, fallback).lifeExp).toBe(71)
  })

  it('clamps each age to its own bounds and rounds to whole years', () => {
    expect(constrainAges({ currentAge: 5, retireAge: 99, lifeExp: 500 }, fallback)).toEqual({
      currentAge: AGE_BOUNDS.currentAge.min,
      retireAge: AGE_BOUNDS.retireAge.max,
      lifeExp: AGE_BOUNDS.lifeExp.max,
    })
    expect(constrainAges({ currentAge: 40.6, retireAge: 65.2, lifeExp: 88.5 }, fallback)).toEqual({
      currentAge: 41,
      retireAge: 65,
      lifeExp: 89,
    })
  })

  it('replaces non-finite ages with the fallback', () => {
    expect(constrainAges({ currentAge: NaN, retireAge: Infinity, lifeExp: 90 }, fallback)).toEqual({
      currentAge: 30,
      retireAge: 65,
      lifeExp: 90,
    })
  })
})

describe('ageRange', () => {
  it('derives the cross-field minimums', () => {
    const ages = { currentAge: 58, retireAge: 66, lifeExp: 85 }
    expect(ageRange('currentAge', ages)).toEqual(AGE_BOUNDS.currentAge)
    expect(ageRange('retireAge', ages)).toEqual({ min: 58, max: AGE_BOUNDS.retireAge.max })
    expect(ageRange('lifeExp', ages)).toEqual({ min: 67, max: AGE_BOUNDS.lifeExp.max })
  })

  it('falls back to the static bounds for young users', () => {
    const ages = { currentAge: 25, retireAge: 55, lifeExp: 85 }
    expect(ageRange('retireAge', ages).min).toBe(AGE_BOUNDS.retireAge.min)
    expect(ageRange('lifeExp', ages).min).toBe(AGE_BOUNDS.lifeExp.min)
  })
})

describe('ageConflict', () => {
  it('is null for consistent ages', () => {
    expect(ageConflict({ currentAge: 40, retireAge: 40, lifeExp: 41 })).toBeNull()
  })

  it('flags retirement before the current age', () => {
    expect(ageConflict({ currentAge: 20, retireAge: 15, lifeExp: 80 })?.key).toBe(
      'dashboard:ageConflict.retireBeforeNow',
    )
  })

  it('flags a horizon that ends at or before retirement', () => {
    expect(ageConflict({ currentAge: 40, retireAge: 70, lifeExp: 70 })?.key).toBe(
      'dashboard:ageConflict.horizonBeforeRetire',
    )
  })

  it('flags non-finite ages', () => {
    expect(ageConflict({ currentAge: NaN, retireAge: 65, lifeExp: 80 })?.key).toBe(
      'dashboard:ageConflict.missing',
    )
  })
})

describe('country defaults', () => {
  it.each(COUNTRIES.map((c) => [c.id, c] as const))('%s defaults satisfy the age rules', (_, c) => {
    const d = c.demographics
    const ages = { currentAge: d.currentAge, retireAge: d.retireAge, lifeExp: d.lifeExpectancy }
    expect(constrainAges(ages, ages)).toEqual(ages)
    expect(ageConflict(ages)).toBeNull()
  })
})
