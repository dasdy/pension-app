import { describe, expect, it } from 'vitest'
import { survivalByAge } from './survival'

describe('survivalByAge', () => {
  it('starts at 1.0 at retireAge and is monotonic non-increasing', () => {
    // 4 paths: deplete at 80, 90, and two survive (null).
    const curve = survivalByAge([80, 90, null, null], 65, 95)
    expect(curve[0]).toEqual({ age: 65, fraction: 1 })
    for (let i = 1; i < curve.length; i++) {
      expect(curve[i].fraction).toBeLessThanOrEqual(curve[i - 1].fraction)
    }
    // Final value = success rate = 2/4.
    expect(curve[curve.length - 1].fraction).toBe(0.5)
  })

  it('counts a path as alive at its depletion age but not after', () => {
    // single path depleting at 80: alive through 79, dead from 80.
    const curve = survivalByAge([80], 78, 82)
    const at = (age: number) => curve.find((p) => p.age === age)!.fraction
    expect(at(79)).toBe(1)
    expect(at(80)).toBe(0)
    expect(at(81)).toBe(0)
  })

  it('returns 0 everywhere for an empty path set', () => {
    const curve = survivalByAge([], 65, 67)
    expect(curve).toHaveLength(3)
    expect(curve.every((p) => p.fraction === 0)).toBe(true)
  })
})
