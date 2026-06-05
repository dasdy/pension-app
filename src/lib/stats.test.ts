import { describe, it, expect } from 'vitest'
import { binomialSePp } from './stats'

describe('binomialSePp', () => {
  it('is zero with no sampling variance (p=0 or p=1) or no samples', () => {
    expect(binomialSePp(0, 200)).toBe(0)
    expect(binomialSePp(1, 200)).toBe(0)
    expect(binomialSePp(0.5, 0)).toBe(0)
  })

  it('peaks at p=0.5', () => {
    const mid = binomialSePp(0.5, 200)
    expect(mid).toBeGreaterThan(binomialSePp(0.2, 200))
    expect(mid).toBeGreaterThan(binomialSePp(0.9, 200))
  })

  it('matches the closed form (p=0.9, n=200 → ~2.12pp)', () => {
    expect(binomialSePp(0.9, 200)).toBeCloseTo(100 * Math.sqrt((0.9 * 0.1) / 200), 10)
    expect(binomialSePp(0.9, 200)).toBeCloseTo(2.121, 2)
  })

  it('shrinks as the sample grows', () => {
    expect(binomialSePp(0.5, 800)).toBeLessThan(binomialSePp(0.5, 200))
  })

  it('clamps out-of-range probabilities', () => {
    expect(binomialSePp(-0.1, 200)).toBe(0)
    expect(binomialSePp(1.1, 200)).toBe(0)
  })
})
