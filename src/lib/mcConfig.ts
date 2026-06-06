/**
 * Monte Carlo configuration shared between the engine and the UI copy that
 * describes it, so the number of simulated paths can't drift from the prose.
 *
 * `runMonteCarlo` runs `MC_PATH_COUNT` paths by default; every "N simulated
 * futures / paths" string in the UI (`INFO.simulations`, `VisualsView`)
 * interpolates this same constant rather than hard-coding a number, so the
 * engine and all the explanatory copy stay in sync from one edit.
 *
 * At 1000 paths the binomial sampling error on the plan-success headline is
 * ≈0.95pp (vs ≈2.1pp at 200), and the percentile bands / ending-balance
 * histogram / survival curve all read noticeably smoother.
 *
 * Kept in its own leaf module (no imports) so the broadly-imported `info.ts`
 * can read it without pulling the whole Monte Carlo engine into the eager bundle.
 */
export const MC_PATH_COUNT = 1000

/**
 * Path count for the max-sustainable-withdrawal-rate binary search only. The search
 * runs ~14 full simulations per result, so it dominates the worker bundle — it stays at
 * the cheaper 200 because its output is already displayed rounded to the ±0.5pp Monte
 * Carlo noise at that count (see `PlanSuccessReadout.roundSwrPct`), so extra paths there
 * would buy precision the UI deliberately doesn't show. Keeping it separate lets the
 * displayed fan/bands/headline use the full `MC_PATH_COUNT` without ballooning the search.
 */
export const MC_SWR_PATH_COUNT = 200
