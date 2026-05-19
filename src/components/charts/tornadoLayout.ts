/**
 * Tornado layout: left column (dLo) = downside, right (dHi) = upside. Asymmetric rows that only
 * compare to baseline must put a negative delta on the left and a positive delta on the right.
 */
export function balanceTornadoSingleSidedDeltas(
  dHi: number,
  dLo: number,
): { dHi: number; dLo: number } {
  const eps = 1e-9
  const hasHi = Math.abs(dHi) >= eps
  const hasLo = Math.abs(dLo) >= eps
  if (hasHi && !hasLo) {
    if (dHi < 0) return { dHi: 0, dLo: dHi }
    return { dHi, dLo }
  }
  if (hasLo && !hasHi) {
    if (dLo > 0) return { dHi: dLo, dLo: 0 }
    return { dHi, dLo }
  }
  return { dHi, dLo }
}
