import {
  inflationVolatilityTornado,
  maxSustainableWithdrawalRate,
  runMonteCarlo,
  type InflationVolTornado,
  type MaxSustainableRateResult,
  type MonteCarloResult,
} from './monteCarlo'
import type { AppState } from './types'

export interface McRequest {
  id: number
  state: AppState
  /**
   * `headlineOnly` computes just `run` and skips the expensive SWR binary search (~14 runs) and the
   * tornado — for the Dashboard success-probability headline, which needs only `run.successRate`.
   */
  opts?: { headlineOnly?: boolean }
}

/** The full Monte Carlo payload the Visuals tab needs from one settled input. */
export interface McBundle {
  /** Fan chart + plan-success readout + crisis panel. */
  run: MonteCarloResult
  /**
   * The same plan with the crisis window disabled — the baseline to diff `run` against so the UI can
   * quantify the crisis cost. Null unless `state.mcCrisis.enabled` (no point spending a second ~200-path
   * run when there's no crisis to subtract).
   */
  runNoCrisis: MonteCarloResult | null
  /**
   * Max sustainable withdrawal rate (its own internal binary search of ~14 runs). Null on a
   * `headlineOnly` run (the search is skipped to keep the Dashboard tab responsive).
   */
  swr: MaxSustainableRateResult | null
  /** Tornado inflation-σ row (2 extra runs); null unless real-mode volatility modeling is on. */
  inflationVol: InflationVolTornado | null
}

export interface McResponse {
  id: number
  result: McBundle
}

// In this project's tsconfig `self` is typed as `Window` (the app ships the DOM
// lib, not the webworker lib, and adding the latter collides with DOM globals).
// Narrow it to the dedicated-worker surface we use so `postMessage` takes a
// single structured-clonable argument.
const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<McRequest>) => void) | null
  postMessage: (message: McResponse) => void
}

ctx.onmessage = ({ data: { id, state, opts } }) => {
  // Headline-only fast path: just the display run (~50ms), no SWR search or tornado. Used by the
  // Dashboard hero, which shows only the success probability.
  const result: McBundle = opts?.headlineOnly
    ? { run: runMonteCarlo(state), runNoCrisis: null, swr: null, inflationVol: null }
    : {
        run: runMonteCarlo(state),
        // Same seed/preset, shock suppressed → a noise-free baseline to subtract the crisis from.
        runNoCrisis: state.mcCrisis.enabled
          ? runMonteCarlo(state, { disableCrisisShock: true })
          : null,
        swr: maxSustainableWithdrawalRate(state),
        // Mirror the tornado's display gate so we don't spend two runs on a hidden row.
        inflationVol:
          state.realMode && state.modelInflationVolatility
            ? inflationVolatilityTornado(state)
            : null,
      }
  ctx.postMessage({ id, result })
}
