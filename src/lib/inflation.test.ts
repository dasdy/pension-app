import { describe, expect, it } from 'vitest'
import { defaultState } from './calc'
import { getCountry } from './countries'
import {
  CONSERVATIVE_SIGMA_MULT,
  cumulativeInflationFactor,
  projectionInflationRate,
  resolveInflationParams,
} from './inflation'

describe('inflation', () => {
  it('returns country sigma when volatility is on', () => {
    const s = defaultState('ua')
    s.modelInflationVolatility = true
    const p = resolveInflationParams(s, getCountry('ua'))
    expect(p.sigma).toBeCloseTo(0.07, 6)
    expect(p.rho).toBeCloseTo(0.65, 6)
    expect(p.volatilityEnabled).toBe(true)
  })

  it('forces sigma to 0 when volatility toggle is off', () => {
    const s = defaultState('ua')
    s.modelInflationVolatility = false
    const p = resolveInflationParams(s, getCountry('ua'))
    expect(p.sigma).toBe(0)
    expect(p.shockSd).toBe(0)
    expect(p.volatilityEnabled).toBe(false)
  })

  it('honors explicit inflationSigma override for tornado', () => {
    const s = defaultState('ua')
    s.modelInflationVolatility = false
    const p = resolveInflationParams(s, getCountry('ua'), { inflationSigma: 0.14 })
    expect(p.sigma).toBeCloseTo(0.14, 6)
    expect(p.volatilityEnabled).toBe(true)
  })

  it('uses conservative rate when volatility is on', () => {
    const s = defaultState('ua')
    s.modelInflationVolatility = true
    s.inflation = 0.05
    const country = getCountry('ua')
    const rate = projectionInflationRate(s, country)
    expect(rate).toBeCloseTo(0.05 + CONSERVATIVE_SIGMA_MULT * 0.07, 6)
  })

  it('uses mean when volatility is off', () => {
    const s = defaultState('ua')
    s.modelInflationVolatility = false
    s.inflation = 0.05
    expect(projectionInflationRate(s, getCountry('ua'))).toBe(0.05)
  })

  it('cumulative factor matches (1 + rate)^years', () => {
    const s = defaultState('cz')
    s.modelInflationVolatility = true
    const country = getCountry('cz')
    const years = 25
    const rate = projectionInflationRate(s, country)
    expect(cumulativeInflationFactor(s, country, years)).toBeCloseTo(
      Math.pow(1 + rate, years),
      8,
    )
  })
})
