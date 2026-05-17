import { calc } from './calc'
import { getCountry } from './countries'
import type { AppState } from './types'

export const CRISIS_PRESETS = {
  mild: { label: 'Mild recession', shocks: [-0.15], summary: 'one −15% year (1990-style)' },
  severe: { label: 'Severe crisis', shocks: [-0.37, 0.25], summary: '2008-style: −37% then +25% rebound' },
  dotcom: {
    label: 'Dot-com / 3-yr slump',
    shocks: [-0.12, -0.21, -0.22],
    summary: '2000–02: three losing years in a row',
  },
  stagflation: {
    label: 'Stagflation',
    shocks: [-0.08, -0.08, -0.08, -0.04],
    summary: '4 flat-to-negative years',
  },
  covid: {
    label: 'COVID flash crash',
    shocks: [-0.2, 0.18],
    summary: '2020: sharp drop, fast snap-back',
  },
} as const

export interface McBand {
  age: number
  p05: number
  p25: number
  p50: number
  p75: number
  p95: number
}

export interface MonteCarloResult {
  bands: McBand[]
  avgReturn: number
  sd: number
  /** Year-1 total contribution (for display); full path uses `scaleContributionsWithInflation` when set */
  annualContrib: number
  annualContribLastYear: number
  years: number
  crisisStartY: number
  preset: (typeof CRISIS_PRESETS)[keyof typeof CRISIS_PRESETS]
  N: number
}

/**
 * Volatility model: every country has roughly one "stocks-like" product (highest expected return)
 * which we use as a proxy for equity exposure. σ scales with that product's share of contributions.
 */
function equityShareProxy(state: AppState): number {
  const country = getCountry(state.countryId)
  const total = calc.totalMonthlyContrib(state)
  if (total <= 0) return 0.4
  let bestKey: string | null = null
  let bestRate = -Infinity
  for (const p of country.products) {
    if (p.defaultReturnRate > bestRate) {
      bestRate = p.defaultReturnRate
      bestKey = p.key
    }
  }
  if (!bestKey) return 0.4
  return state.products[bestKey].monthly / total
}

export function runMonteCarlo(state: AppState): MonteCarloResult {
  const country = getCountry(state.countryId)
  const years = Math.max(1, state.retireAge - state.currentAge)
  const totalContrib = calc.totalMonthlyContrib(state)
  let avgReturn = 0
  if (totalContrib > 0) {
    for (const p of country.products) {
      const w = state.products[p.key].monthly / totalContrib
      avgReturn += w * state.products[p.key].returnRate
    }
  } else {
    avgReturn = 0.05
  }
  const sd = 0.04 + equityShareProxy(state) * 0.13

  const annualContribYear0 = calc.annualInvestedForYear(state, 0)
  const annualContribLastYear =
    years > 0 ? calc.annualInvestedForYear(state, Math.max(0, years - 1)) : annualContribYear0

  const crisis = state.mcCrisis
  const preset = CRISIS_PRESETS[crisis.type] || CRISIS_PRESETS.severe
  const crisisStartY = Math.max(
    1,
    Math.min(years - preset.shocks.length, crisis.age - state.currentAge),
  )
  const crisisOverride: Record<number, number> = {}
  if (crisis.enabled) {
    preset.shocks.forEach((shock, i) => {
      crisisOverride[crisisStartY + i] = shock
    })
  }

  let seed =
    (years * 1009 +
      Math.round(avgReturn * 10000) +
      Math.round(annualContribYear0) +
      (crisis.enabled ? crisis.age * 31 + preset.shocks.length * 7 + 991 : 0)) |
    0
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }
  const gauss = () => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(2 * Math.PI * rand())

  const N = 200
  const sims: number[][] = []
  for (let s = 0; s < N; s++) {
    let bal = 0
    const row = [0]
    for (let y = 1; y <= years; y++) {
      const r =
        crisisOverride[y] !== undefined ? crisisOverride[y] : avgReturn + sd * gauss()
      const add = calc.annualInvestedForYear(state, y - 1)
      bal = bal * (1 + r) + add
      row.push(bal)
    }
    sims.push(row)
  }

  const bands: McBand[] = []
  for (let y = 0; y <= years; y++) {
    const col = sims.map((s) => s[y]).sort((a, b) => a - b)
    const q = (p: number) => col[Math.min(col.length - 1, Math.floor(col.length * p))]
    bands.push({
      age: state.currentAge + y,
      p05: q(0.05),
      p25: q(0.25),
      p50: q(0.5),
      p75: q(0.75),
      p95: q(0.95),
    })
  }

  if (state.realMode) {
    bands.forEach((b, i) => {
      const d = Math.pow(1 + state.inflation, i)
      b.p05 /= d
      b.p25 /= d
      b.p50 /= d
      b.p75 /= d
      b.p95 /= d
    })
  }

  return {
    bands,
    avgReturn,
    sd,
    annualContrib: annualContribYear0,
    annualContribLastYear,
    years,
    crisisStartY,
    preset,
    N,
  }
}
