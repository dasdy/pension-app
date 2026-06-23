import { describe, expect, it } from 'vitest'
import {
  LONGEVITY_SURVIVAL_FRACTION,
  lifeExpForMode,
  longevityAgeForPercentile,
  survivalFractionAtAge,
} from './longevity'

describe('longevityAgeForPercentile', () => {
  it('returns the median age exactly at the 50% survival fraction', () => {
    expect(longevityAgeForPercentile(40, 85, 0.5)).toBe(85)
    expect(longevityAgeForPercentile(65, 88, 0.5)).toBe(88)
  })

  it('is monotonically older as the surviving fraction shrinks (higher percentile)', () => {
    const median = longevityAgeForPercentile(40, 85, 0.5)
    const p75 = longevityAgeForPercentile(40, 85, 0.25)
    const p90 = longevityAgeForPercentile(40, 85, 0.1)
    const p95 = longevityAgeForPercentile(40, 85, 0.05)
    expect(p75).toBeGreaterThan(median)
    expect(p90).toBeGreaterThan(p75)
    expect(p95).toBeGreaterThan(p90)
  })

  it('produces plausible upper-tail ages (median 85 → 90th-pct in the mid-90s)', () => {
    const p90 = longevityAgeForPercentile(40, 85, 0.1)
    expect(p90).toBeGreaterThanOrEqual(92)
    expect(p90).toBeLessThanOrEqual(100)
  })

  it('clamps to the [60, 110] horizon bounds', () => {
    // A tiny surviving fraction would push the age past 110.
    expect(longevityAgeForPercentile(40, 85, 1e-6)).toBeLessThanOrEqual(110)
    expect(longevityAgeForPercentile(40, 85, 1e-6)).toBeGreaterThanOrEqual(60)
  })

  it('falls back to the clamped median for degenerate inputs', () => {
    expect(longevityAgeForPercentile(90, 85, 0.1)).toBe(85) // median <= currentAge
    expect(longevityAgeForPercentile(40, 85, 0)).toBe(85) // fraction out of (0,1)
    expect(longevityAgeForPercentile(40, 85, 1)).toBe(85)
    expect(longevityAgeForPercentile(40, 85, 0.1, 0)).toBe(85) // non-positive dispersion
  })
})

describe('survivalFractionAtAge', () => {
  it('is the inverse of longevityAgeForPercentile (round-trips the fraction)', () => {
    // Use a fraction whose age does not hit the clamp so the inverse is exact-ish.
    const s = 0.1
    const age = longevityAgeForPercentile(40, 85, s)
    expect(survivalFractionAtAge(40, 85, age)).toBeCloseTo(s, 1)
  })

  it('returns ~0.5 at the median age and 1 at/below the current age', () => {
    expect(survivalFractionAtAge(40, 85, 85)).toBeCloseTo(0.5, 2)
    expect(survivalFractionAtAge(40, 85, 40)).toBe(1)
    expect(survivalFractionAtAge(40, 85, 30)).toBe(1)
  })

  it('decreases monotonically with age', () => {
    const a = survivalFractionAtAge(40, 85, 80)
    const b = survivalFractionAtAge(40, 85, 90)
    const c = survivalFractionAtAge(40, 85, 100)
    expect(a).toBeGreaterThan(b)
    expect(b).toBeGreaterThan(c)
  })
})

describe('lifeExpForMode', () => {
  it('returns null for custom and the percentile age otherwise', () => {
    expect(lifeExpForMode('custom', 40, 85)).toBeNull()
    expect(lifeExpForMode('median', 40, 85)).toBe(85)
    expect(lifeExpForMode('p90', 40, 85)).toBe(
      longevityAgeForPercentile(40, 85, LONGEVITY_SURVIVAL_FRACTION.p90),
    )
  })
})
