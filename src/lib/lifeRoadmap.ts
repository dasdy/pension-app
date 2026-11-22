import { calc } from './calc'
import type { AppState, PickedSummary, Summary } from './types'

/**
 * The money figures shared by the desktop `LifeRoadmap` (horizontal SVG) and the
 * `MobileRoadmap` (vertical route). Values follow `state.realMode` via `picked`.
 */

/** How the yearly contribution moves over the accumulation phase. */
export type RoadmapInvest =
  /** No accumulation years left. */
  | { kind: 'none' }
  /** Roughly constant (flat contributions, or a change under 100 currency units). */
  | { kind: 'flat'; perYear: number }
  /** Inflation-scaled contributions that visibly grow from `first` to `last`. */
  | { kind: 'path'; first: number; last: number }

export interface RoadmapModel {
  /** Portfolio at retirement. */
  portfolio: number
  invest: RoadmapInvest
  /** Planned gross draw per year in retirement. */
  annualDraw: number
}

/** A contribution change smaller than this (currency units/yr) reads as flat. */
const VISIBLE_GROWTH = 100

export function roadmapModel(
  state: AppState,
  summary: Summary,
  picked: PickedSummary,
): RoadmapModel {
  const invested = picked.series
    .filter((pt) => pt.phase === 'accumulation' && pt.annualInvested != null)
    .map((pt) => pt.annualInvested!)

  let invest: RoadmapInvest = { kind: 'none' }
  if (invested.length > 0) {
    const first = invested[0]
    const last = invested[invested.length - 1]
    invest =
      state.scaleContributionsWithInflation && Math.abs(last - first) > VISIBLE_GROWTH
        ? { kind: 'path', first, last }
        : { kind: 'flat', perYear: first }
  }

  return {
    portfolio: picked.portfolio,
    invest,
    annualDraw: calc.plannedGrossDrawMonthly(state, summary) * 12,
  }
}
