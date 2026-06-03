/**
 * Turns a Monte Carlo `depletionAges` array (one entry per path; `null` means the
 * portfolio survived to `lifeExp`) into a survival-by-age curve: for each
 * retirement age, the share of simulated paths whose portfolio still has money
 * left at that age.
 *
 * A path is "still alive at age a" when it never depleted (`null`) or depleted
 * strictly after a. The curve therefore starts at 1.0 at `retireAge` and is
 * monotonically non-increasing through `lifeExp` (the final value equals the
 * Monte Carlo `successRate`).
 */
export interface SurvivalPoint {
  age: number
  /** Share of paths with a positive balance at this age, in [0, 1]. */
  fraction: number
}

export function survivalByAge(
  depletionAges: (number | null)[],
  retireAge: number,
  lifeExp: number,
): SurvivalPoint[] {
  const n = depletionAges.length
  const out: SurvivalPoint[] = []
  for (let age = retireAge; age <= lifeExp; age++) {
    const alive = depletionAges.filter((d) => d === null || d > age).length
    out.push({ age, fraction: n > 0 ? alive / n : 0 })
  }
  return out
}
