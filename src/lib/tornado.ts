import { calc, cloneAppState } from './calc'
import { getCountry } from './countries'
import { fmt } from './format'
import { countryInflationVolatility } from './inflation'
import type { InflationVolTornado } from './monteCarlo'
import { msg, type MsgDescriptor } from './msg'
import type { AppState, Summary, TornadoMode } from './types'

/**
 * The sensitivity-tornado model shared by the desktop `SensitivityTornado` and the
 * `MobileTornado`. Everything that decides *what* the chart says lives here: which levers
 * exist, how each one mutates a copy of the state, which metric is compared, how
 * single-sided deltas are placed, and the bar scale. The renderers only lay the rows out.
 *
 * Bar widths: `barFraction(delta, scale)` is the share (0..1) of one half of the chart.
 * The desktop draws each side in its own half-width box (`× 100%`); mobile draws both
 * sides on one full-width track that grows from a centre axis (`× 50%`).
 */

/** Row ids in render order. Fixed: sorting by impact would reshuffle rows on a metric toggle. */
export type TornadoRowId =
  | 'retire'
  | 'return'
  | 'contrib'
  | 'start'
  | 'inflation'
  | 'contribIndexation'
  | 'inflationSigma'

type DeterministicRowId = Exclude<TornadoRowId, 'inflationSigma'>

export interface TornadoRow {
  id: TornadoRowId
  /** Full label (desktop, screen-reader table). */
  label: MsgDescriptor
  /** Compact label for narrow layouts. */
  shortLabel: MsgDescriptor
  /** What the left (downside) and right (upside) legs change, e.g. "−2 yrs" / "+2 yrs". */
  loSide: MsgDescriptor
  hiSide: MsgDescriptor
  /** Change vs baseline in the chosen metric. Left bar = `dLo`, right bar = `dHi`. */
  dLo: number
  dHi: number
}

export interface TornadoModel {
  /** Baseline value of the chosen metric. */
  baseValue: number
  rows: TornadoRow[]
  /** Divisor for `barFraction`: the largest |delta| across rows, floored at 1 currency unit. */
  scale: number
  /** True when the inflation-σ row applies, even while its Monte Carlo inputs are pending. */
  inflationSigmaApplies: boolean
}

/** Replacement-ratio sensitivity: salary path flat vs inflation-tracked (nominal mode only). */
export interface ReplacementSensitivity {
  /** Baseline replacement ratio as a fraction (0.62 = 62%). */
  baselineRatio: number
  label: MsgDescriptor
  shortLabel: MsgDescriptor
  /** Deltas in ratio units: 0.05 = 5 percentage points. */
  dLo: number
  dHi: number
  scale: number
}

/**
 * Smallest replacement-row scale, in ratio units: 0.005 = 0.5 pp. Below this a delta is
 * noise and should not draw as a full bar. (The desktop once used `0.5`, i.e. 50 pp, which
 * drew a typical few-pp change as a sliver.)
 */
export const REPLACEMENT_SCALE_FLOOR = 0.005

/** Smallest main-row scale, in currency units, so an all-zero tornado doesn't divide by 0. */
const METRIC_SCALE_FLOOR = 1

/** One summary per lever leg. Expensive (about 11 `calc.summary` runs); memoize on the state. */
export interface TornadoScenarios {
  legs: Record<DeterministicRowId, { hi: Summary; lo: Summary | null }>
  /** The salary-path flip and its summary; null in real mode, where the row is hidden. */
  salaryPath: { state: AppState; summary: Summary } | null
}

interface Lever {
  id: DeterministicRowId
  hi: (s: AppState, base: AppState) => void
  /** `null` = single-sided lever: the low leg is the baseline. */
  lo: ((s: AppState) => void) | null
}

/** Shift every product's return by `by`. A downward shift stops at 0. */
function shiftReturns(s: AppState, by: number) {
  const shift = (r: number) => (by < 0 ? Math.max(0, r + by) : r + by)
  for (const p of getCountry(s.countryId).products) {
    const row = s.products[p.key]
    if (row.returnModel === 'fxBlended' && p.returnModel === 'fxBlended') {
      row.assetReturn = shift(row.assetReturn)
    } else {
      row.returnRate = shift(row.returnRate)
    }
  }
}

function scaleContributions(s: AppState, factor: number) {
  for (const k of Object.keys(s.products)) s.products[k].monthly *= factor
}

const LEVERS: Lever[] = [
  {
    id: 'retire',
    hi: (s) => {
      s.retireAge = Math.min(s.lifeExp - 1, s.retireAge + 2)
    },
    lo: (s) => {
      s.retireAge = Math.max(s.currentAge + 1, s.retireAge - 2)
    },
  },
  { id: 'return', hi: (s) => shiftReturns(s, 0.01), lo: (s) => shiftReturns(s, -0.01) },
  { id: 'contrib', hi: (s) => scaleContributions(s, 1.25), lo: (s) => scaleContributions(s, 0.75) },
  {
    id: 'start',
    hi: (s) => {
      s.currentAge = Math.max(18, s.currentAge - 5)
    },
    lo: (s) => {
      s.currentAge = Math.min(s.retireAge - 1, s.currentAge + 5)
    },
  },
  {
    id: 'inflation',
    hi: (s) => {
      s.inflation = Math.max(0, s.inflation - 0.01)
    },
    lo: (s) => {
      s.inflation += 0.01
    },
  },
  {
    id: 'contribIndexation',
    hi: (s, base) => {
      s.scaleContributionsWithInflation = !base.scaleContributionsWithInflation
    },
    lo: null,
  },
]

function simulate(state: AppState, mutate: (s: AppState, base: AppState) => void) {
  const s = cloneAppState(state)
  mutate(s, state)
  return { state: s, summary: calc.summary(s) }
}

/** Run every what-if leg once. Independent of the metric, so a Portfolio/Pension toggle is free. */
export function tornadoScenarios(state: AppState): TornadoScenarios {
  const legs = {} as TornadoScenarios['legs']
  for (const lever of LEVERS) {
    legs[lever.id] = {
      hi: simulate(state, lever.hi).summary,
      lo: lever.lo ? simulate(state, lever.lo).summary : null,
    }
  }
  const salaryPath = state.realMode
    ? null
    : simulate(state, (s, base) => {
        s.scaleSalaryWithInflation = !base.scaleSalaryWithInflation
      })
  return { legs, salaryPath }
}

/** The compared metric: portfolio at retirement, or total monthly pension. */
export function tornadoMetric(state: AppState, sm: Summary, mode: TornadoMode): number {
  if (mode === 'pension')
    return state.realMode ? sm.afterTaxReal + sm.stateReal : sm.totalMonthlyNom
  return state.realMode ? sm.portfolioReal : sm.portfolioNom
}

/**
 * Left column (dLo) = downside, right (dHi) = upside. A single-sided row that only compares
 * to baseline must put a negative delta on the left and a positive delta on the right.
 */
export function balanceSingleSidedDeltas(dHi: number, dLo: number): { dHi: number; dLo: number } {
  const eps = 1e-9
  const hasHi = Math.abs(dHi) >= eps
  const hasLo = Math.abs(dLo) >= eps
  if (hasHi && !hasLo && dHi < 0) return { dHi: 0, dLo: dHi }
  if (hasLo && !hasHi && dLo > 0) return { dHi: dLo, dLo: 0 }
  return { dHi, dLo }
}

/** Share (0..1) of one half of the chart that a bar of |delta| fills. */
export function barFraction(delta: number, scale: number): number {
  return scale > 0 ? Math.min(1, Math.abs(delta) / scale) : 0
}

const k = (leaf: string) => `charts:tornado.${leaf}`

function rowLabels(id: DeterministicRowId, state: AppState) {
  const holdFlat = state.scaleContributionsWithInflation
  switch (id) {
    case 'retire':
      return {
        label: k('rows.retire'),
        shortLabel: k('rows.retire'),
        lo: k('side.minus2y'),
        hi: k('side.plus2y'),
      }
    case 'return':
      return {
        label: k('rows.return'),
        shortLabel: k('rows.return'),
        lo: k('side.minus1pct'),
        hi: k('side.plus1pct'),
      }
    case 'contrib':
      return {
        label: k('rows.contrib'),
        shortLabel: k('rows.contrib'),
        lo: k('side.minus25pct'),
        hi: k('side.plus25pct'),
      }
    case 'start':
      return {
        label: k('rows.start'),
        shortLabel: k('mobileRows.start'),
        lo: k('side.plus5y'),
        hi: k('side.minus5y'),
      }
    case 'inflation':
      return {
        label: k('rows.inflation'),
        shortLabel: k('rows.inflation'),
        lo: k('side.higher'),
        hi: k('side.lower'),
      }
    case 'contribIndexation':
      return {
        label: k(holdFlat ? 'rows.holdFlat' : 'rows.growWithInflation'),
        shortLabel: k(holdFlat ? 'mobileRows.holdFlat' : 'mobileRows.growWithInflation'),
        lo: k('side.baseline'),
        hi: k('side.opposite'),
      }
  }
}

/**
 * Inflation-σ row (real mode only): compares the MC 5th-percentile real portfolio at
 * retirement under σ = 0 vs σ = 2× the country default, on the same return paths. Right =
 * σ off, left = ×2σ. For the pension metric the portfolio-derived income scales linearly;
 * the state pension is fixed.
 */
function inflationSigmaRow(
  baseSum: Summary,
  mode: TornadoMode,
  vol: InflationVolTornado,
  sigma: number,
  locale: string,
): TornadoRow {
  const toMetric = (portfolioReal: number) => {
    if (mode === 'portfolio') return portfolioReal
    const baseP = baseSum.portfolioReal
    if (baseP <= 0) return baseSum.stateReal
    return baseSum.afterTaxReal * (portfolioReal / baseP) + baseSum.stateReal
  }
  const lowP5 = toMetric(vol.lowSigmaP05)
  const highP5 = toMetric(vol.highSigmaP05)
  const label = msg(k('rows.inflationSigma'))
  return {
    id: 'inflationSigma',
    label,
    shortLabel: label,
    loSide: msg(k('side.sigmaTimes2'), { value: fmt.pct(sigma * 2, 1, locale) }),
    hiSide: msg(k('side.sigmaOff')),
    dHi: lowP5 - highP5,
    dLo: highP5 - lowP5,
  }
}

export function tornadoModel(
  state: AppState,
  baseSum: Summary,
  mode: TornadoMode,
  scenarios: TornadoScenarios,
  inflationVol: InflationVolTornado | null,
): TornadoModel {
  const baseValue = tornadoMetric(state, baseSum, mode)
  const rows: TornadoRow[] = LEVERS.map(({ id }) => {
    const leg = scenarios.legs[id]
    const hi = tornadoMetric(state, leg.hi, mode)
    const lo = leg.lo ? tornadoMetric(state, leg.lo, mode) : baseValue
    const { dHi, dLo } = balanceSingleSidedDeltas(hi - baseValue, lo - baseValue)
    const l = rowLabels(id, state)
    return {
      id,
      label: msg(l.label),
      shortLabel: msg(l.shortLabel),
      loSide: msg(l.lo),
      hiSide: msg(l.hi),
      dHi,
      dLo,
    }
  })

  const sigma = countryInflationVolatility(getCountry(state.countryId)).sigma
  const inflationSigmaApplies = state.realMode && state.modelInflationVolatility && sigma > 0
  if (inflationSigmaApplies && inflationVol) {
    rows.push(
      inflationSigmaRow(
        baseSum,
        mode,
        inflationVol,
        sigma,
        getCountry(state.countryId).currency.locale,
      ),
    )
  }

  const scale = Math.max(
    METRIC_SCALE_FLOOR,
    ...rows.flatMap((r) => [Math.abs(r.dHi), Math.abs(r.dLo)]),
  )
  return { baseValue, rows, scale, inflationSigmaApplies }
}

/** Replacement-ratio row; null in real mode (the salary-path contrast is a nominal benchmark). */
export function replacementSensitivity(
  state: AppState,
  baseSum: Summary,
  scenarios: TornadoScenarios,
): ReplacementSensitivity | null {
  if (state.realMode || !scenarios.salaryPath) return null
  const baselineRatio = calc.replacementRatio(state, baseSum)
  const alt = scenarios.salaryPath
  const altRatio = calc.replacementRatio(alt.state, alt.summary)
  const { dHi, dLo } = balanceSingleSidedDeltas(altRatio - baselineRatio, 0)
  const flat = state.scaleSalaryWithInflation
  return {
    baselineRatio,
    label: msg(k(flat ? 'rows.salaryFlat' : 'rows.salaryTracks')),
    shortLabel: msg(k(flat ? 'mobileRows.salaryFlat' : 'mobileRows.salaryTracks')),
    dHi,
    dLo,
    scale: Math.max(REPLACEMENT_SCALE_FLOOR, Math.abs(dHi), Math.abs(dLo)),
  }
}
