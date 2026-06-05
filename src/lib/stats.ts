/**
 * Standard error of a sample proportion (binomial), expressed in **percentage
 * points** — i.e. `100 * sqrt(p*(1-p)/n)`. Used to frame the honest uncertainty on a
 * Monte-Carlo success rate estimated from a finite path count, so a single percentage
 * doesn't imply precision the sample can't deliver (e.g. p=0.9 at n=200 → ±2.1pp).
 *
 * Returns 0 when `p` is 0 or 1 (no sampling variance) or when `n <= 0`.
 */
export function binomialSePp(p: number, n: number): number {
  if (n <= 0) return 0
  const clamped = Math.min(1, Math.max(0, p))
  return 100 * Math.sqrt((clamped * (1 - clamped)) / n)
}
