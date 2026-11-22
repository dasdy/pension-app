import { describe, expect, it } from 'vitest'
import { calc, defaultState } from './calc'
import type { InflationVolTornado } from './monteCarlo'
import {
  balanceSingleSidedDeltas,
  barFraction,
  REPLACEMENT_SCALE_FLOOR,
  replacementSensitivity,
  tornadoMetric,
  tornadoModel,
  tornadoScenarios,
} from './tornado'

const setup = (countryId = 'cz', mutate?: (s: ReturnType<typeof defaultState>) => void) => {
  const state = defaultState(countryId)
  mutate?.(state)
  const baseSum = calc.summary(state)
  return { state, baseSum, scenarios: tornadoScenarios(state) }
}

describe('replacementSensitivity', () => {
  it('scale floor is 0.5 pp in ratio units, not 50 pp (desktop/mobile drift regression)', () => {
    expect(REPLACEMENT_SCALE_FLOOR).toBe(0.005)
  })

  it('draws a few-pp change as a full bar, not a sliver', () => {
    // Close to retirement, the salary-path flip compounds over only a few years, so the
    // replacement ratio moves by a few pp: under the old 0.5 (= 50 pp) floor this drew
    // at a fraction of its half.
    const { state, baseSum, scenarios } = setup('cz', (s) => {
      s.realMode = false
      s.currentAge = s.retireAge - 3
    })
    const r = replacementSensitivity(state, baseSum, scenarios)
    expect(r).not.toBeNull()
    const delta = Math.max(Math.abs(r!.dHi), Math.abs(r!.dLo))
    expect(delta).toBeGreaterThan(REPLACEMENT_SCALE_FLOOR)
    expect(delta).toBeLessThan(0.5)
    expect(barFraction(delta, r!.scale)).toBeCloseTo(1, 9)
  })

  it('keeps sub-0.5 pp noise small', () => {
    expect(barFraction(0.001, Math.max(REPLACEMENT_SCALE_FLOOR, 0.001))).toBeCloseTo(0.2, 9)
  })

  it('is hidden in real mode', () => {
    const { state, baseSum, scenarios } = setup('cz', (s) => {
      s.realMode = true
    })
    expect(scenarios.salaryPath).toBeNull()
    expect(replacementSensitivity(state, baseSum, scenarios)).toBeNull()
  })

  it('labels the row by the current salary assumption', () => {
    const flat = setup('cz', (s) => {
      s.realMode = false
      s.scaleSalaryWithInflation = true
    })
    expect(replacementSensitivity(flat.state, flat.baseSum, flat.scenarios)!.label.key).toBe(
      'charts:tornado.rows.salaryFlat',
    )
    const tracks = setup('cz', (s) => {
      s.realMode = false
      s.scaleSalaryWithInflation = false
    })
    expect(
      replacementSensitivity(tracks.state, tracks.baseSum, tracks.scenarios)!.shortLabel.key,
    ).toBe('charts:tornado.mobileRows.salaryTracks')
  })
})

describe('tornadoModel', () => {
  it('returns the six deterministic levers in a fixed order for both metrics', () => {
    const { state, baseSum, scenarios } = setup()
    const order = ['retire', 'return', 'contrib', 'start', 'inflation', 'contribIndexation']
    for (const mode of ['portfolio', 'pension'] as const) {
      const m = tornadoModel(state, baseSum, mode, scenarios, null)
      expect(m.rows.map((r) => r.id)).toEqual(order)
      expect(m.baseValue).toBe(tornadoMetric(state, baseSum, mode))
    }
  })

  it('points each lever the expected way', () => {
    const { state, baseSum, scenarios } = setup('cz', (s) => {
      s.realMode = false
    })
    const rows = Object.fromEntries(
      tornadoModel(state, baseSum, 'portfolio', scenarios, null).rows.map((r) => [r.id, r]),
    )
    // More years, more return, more money in, earlier start: all bigger pots.
    for (const id of ['retire', 'return', 'contrib', 'start']) {
      expect(rows[id].dHi).toBeGreaterThan(0)
      expect(rows[id].dLo).toBeLessThan(0)
    }
  })

  it('puts a single-sided lever on the side its sign says', () => {
    const { state, baseSum, scenarios } = setup()
    const row = tornadoModel(state, baseSum, 'portfolio', scenarios, null).rows.find(
      (r) => r.id === 'contribIndexation',
    )!
    expect(row.dHi >= 0).toBe(true)
    expect(row.dLo <= 0).toBe(true)
    expect(row.dHi === 0 || row.dLo === 0).toBe(true)
  })

  it('scale is the largest |delta| and every bar fits in its half', () => {
    const { state, baseSum, scenarios } = setup()
    const m = tornadoModel(state, baseSum, 'pension', scenarios, null)
    const largest = Math.max(...m.rows.flatMap((r) => [Math.abs(r.dHi), Math.abs(r.dLo)]))
    expect(m.scale).toBe(Math.max(1, largest))
    for (const r of m.rows) {
      expect(barFraction(r.dHi, m.scale)).toBeLessThanOrEqual(1)
      expect(barFraction(r.dLo, m.scale)).toBeLessThanOrEqual(1)
    }
  })

  it('appends the inflation-σ row only in real mode with volatility on and MC landed', () => {
    const vol: InflationVolTornado = {
      lowSigmaP05: 1_200_000,
      highSigmaP05: 1_000_000,
      defaultSigma: 0.01,
      retireIdx: 30,
    }
    const real = setup('cz', (s) => {
      s.realMode = true
      s.modelInflationVolatility = true
    })
    const pending = tornadoModel(real.state, real.baseSum, 'portfolio', real.scenarios, null)
    expect(pending.inflationSigmaApplies).toBe(true)
    expect(pending.rows.at(-1)!.id).toBe('contribIndexation')

    const landed = tornadoModel(real.state, real.baseSum, 'portfolio', real.scenarios, vol)
    const row = landed.rows.at(-1)!
    expect(row.id).toBe('inflationSigma')
    expect(row.dHi).toBe(200_000)
    expect(row.dLo).toBe(-200_000)
    expect(row.hiSide.key).toBe('charts:tornado.side.sigmaOff')
    expect(row.loSide.key).toBe('charts:tornado.side.sigmaTimes2')

    const nominal = setup('cz', (s) => {
      s.realMode = false
      s.modelInflationVolatility = true
    })
    const m = tornadoModel(nominal.state, nominal.baseSum, 'portfolio', nominal.scenarios, vol)
    expect(m.inflationSigmaApplies).toBe(false)
    expect(m.rows.some((r) => r.id === 'inflationSigma')).toBe(false)
  })

  it('does not mutate the input state', () => {
    const state = defaultState('cz')
    const before = structuredClone(state)
    tornadoScenarios(state)
    expect(state).toEqual(before)
  })
})

describe('balanceSingleSidedDeltas', () => {
  it('moves a lone negative upside to the downside', () => {
    expect(balanceSingleSidedDeltas(-5, 0)).toEqual({ dHi: 0, dLo: -5 })
  })
  it('moves a lone positive downside to the upside', () => {
    expect(balanceSingleSidedDeltas(0, 5)).toEqual({ dHi: 5, dLo: 0 })
  })
  it('leaves two-sided rows alone', () => {
    expect(balanceSingleSidedDeltas(3, -2)).toEqual({ dHi: 3, dLo: -2 })
  })
})
