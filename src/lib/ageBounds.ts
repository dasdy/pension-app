import type { AppState } from './types'
import { msg, type MsgDescriptor } from './msg'

/**
 * Bounds for the three life-stage ages, the single source of truth shared by the
 * About-you inputs, the store setters, persisted-state sanitising and the longevity helper.
 *
 * `retireAge.max` equals `currentAge.max` so an already-retired user (retireAge === currentAge)
 * can always be represented.
 */
export const AGE_BOUNDS = {
  currentAge: { min: 18, max: 80 },
  retireAge: { min: 50, max: 80 },
  lifeExp: { min: 60, max: 110 },
} as const

export type Ages = Pick<AppState, 'currentAge' | 'retireAge' | 'lifeExp'>
export type AgeKey = keyof Ages

export const AGE_KEYS: readonly AgeKey[] = ['currentAge', 'retireAge', 'lifeExp']

export function isAgeKey(key: string): key is AgeKey {
  return (AGE_KEYS as readonly string[]).includes(key)
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

/**
 * The range one age input may take, given the other two ages. `currentAge` is the anchor
 * (editing it pushes the others), so only its own bounds apply. Retirement cannot come
 * before the current age (equal means already retired), and the plan must run at least one
 * year past retirement.
 */
export function ageRange(key: AgeKey, ages: Ages): { min: number; max: number } {
  switch (key) {
    case 'currentAge':
      return { ...AGE_BOUNDS.currentAge }
    case 'retireAge':
      return {
        min: Math.max(AGE_BOUNDS.retireAge.min, ages.currentAge),
        max: AGE_BOUNDS.retireAge.max,
      }
    case 'lifeExp':
      return {
        min: Math.max(AGE_BOUNDS.lifeExp.min, ages.retireAge + 1),
        max: AGE_BOUNDS.lifeExp.max,
      }
  }
}

/**
 * Round each age to a whole year, clamp it to its own bounds, then restore
 * `currentAge ≤ retireAge < lifeExp` by moving the later ages up. Non-finite ages fall back
 * to `fallback` (typically the country defaults).
 *
 * Moving later ages up (rather than pulling earlier ones down) means an edit to an earlier
 * age carries the dependent ages with it, and an edit that would put a later age before an
 * earlier one is held at the earliest allowed value.
 */
export function constrainAges(ages: Ages, fallback: Ages): Ages {
  const pick = (k: AgeKey) => {
    const v = ages[k]
    const n = Number.isFinite(v) ? v : fallback[k]
    return clamp(Math.round(n), AGE_BOUNDS[k].min, AGE_BOUNDS[k].max)
  }
  const currentAge = pick('currentAge')
  const retireAge = Math.max(pick('retireAge'), currentAge)
  const lifeExp = Math.max(pick('lifeExp'), retireAge + 1)
  return { currentAge, retireAge, lifeExp }
}

/**
 * Explains why a set of ages cannot be projected, or returns null when they are consistent.
 * The store guards should make this unreachable; result surfaces still check it so that a
 * contradictory plan never shows as "100% success".
 */
export function ageConflict(ages: Ages): MsgDescriptor | null {
  const { currentAge, retireAge, lifeExp } = ages
  if (![currentAge, retireAge, lifeExp].every(Number.isFinite)) {
    return msg('dashboard:ageConflict.missing')
  }
  if (retireAge < currentAge) {
    return msg('dashboard:ageConflict.retireBeforeNow', { retire: retireAge, current: currentAge })
  }
  if (lifeExp <= retireAge) {
    return msg('dashboard:ageConflict.horizonBeforeRetire', { life: lifeExp, retire: retireAge })
  }
  return null
}
