import type { McBand } from './monteCarlo'
import type { PickedSummary } from './types'

export interface McIncomePercentiles {
  /** Total monthly retirement income (from-investments draw + fixed state pension) at each percentile. */
  p05: number
  p25: number
  p50: number
  p75: number
  p95: number
  /** State-pension monthly income — a path-independent floor, identical across percentiles. */
  statePension: number
  /** Median (p50) monthly income drawn from the portfolio, excluding the state pension. */
  fromInvestmentsMedian: number
  /** The deterministic dashboard total monthly income, for placing the headline within the spread. */
  deterministicTotal: number
}

/**
 * Translate the Monte Carlo retirement-date portfolio band into a *monthly income*
 * spread — the metric people actually plan around — rather than a balance.
 *
 * Both supported draw rules are **linear** in the retirement-date portfolio: the
 * amortized PMT depletes the real pot to zero at `lifeExp` (payment ∝ portfolio) and
 * the fixed-rate rule is `rate × portfolio / 12`. The realised effective withdrawal-tax
 * rate is sized once at retirement, so the **after-tax** draw is linear too. We can
 * therefore scale the canonical deterministic after-tax draw (`picked.afterTax`) by
 * each percentile's pot relative to the deterministic pot — no need to re-run the draw
 * or re-derive tax. The state pension (`picked.state`) is path-independent (the MC paths
 * model the portfolio only), so it's added as a fixed floor to every percentile.
 *
 * Everything is in the active money basis: the band is already deflated in real mode,
 * matching `picked`. Returns zeros when the deterministic pot is empty (`picked.portfolio
 * <= 0`), since there is no draw to scale.
 *
 * Caveat carried into the UI copy: this is the income implied by each simulated *starting
 * pot* under the plan's draw rule. It captures accumulation uncertainty; post-retirement
 * sequence risk on income is shown by the survival / depletion cards, not here.
 */
export function mcIncomePercentiles(
  retireBand: McBand,
  picked: PickedSummary,
): McIncomePercentiles {
  const state = picked.state
  const pot = picked.portfolio
  // No portfolio to draw from: income is the state pension floor only.
  if (pot <= 0) {
    return {
      p05: state,
      p25: state,
      p50: state,
      p75: state,
      p95: state,
      statePension: state,
      fromInvestmentsMedian: 0,
      deterministicTotal: picked.total,
    }
  }
  const drawAt = (potValue: number) => (picked.afterTax * potValue) / pot
  const total = (potValue: number) => drawAt(potValue) + state
  return {
    p05: total(retireBand.p05),
    p25: total(retireBand.p25),
    p50: total(retireBand.p50),
    p75: total(retireBand.p75),
    p95: total(retireBand.p95),
    statePension: state,
    fromInvestmentsMedian: drawAt(retireBand.p50),
    deterministicTotal: picked.total,
  }
}
