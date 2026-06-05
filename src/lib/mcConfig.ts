/**
 * Monte Carlo configuration shared between the engine and the UI copy that
 * describes it, so the number of simulated paths can't drift from the prose.
 *
 * `runMonteCarlo` runs exactly `MC_PATH_COUNT` paths; every "N simulated
 * futures / paths" string in the UI (`INFO.simulations`, `VisualsView`)
 * interpolates this same constant rather than hard-coding "200". Raising the
 * path count (see backlog T1.12) therefore updates the engine and all the
 * explanatory copy in one edit.
 *
 * Kept in its own leaf module (no imports) so the broadly-imported `info.ts`
 * can read it without pulling the whole Monte Carlo engine into the eager bundle.
 */
export const MC_PATH_COUNT = 200
