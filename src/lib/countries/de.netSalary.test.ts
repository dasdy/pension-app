import { describe, expect, it } from 'vitest'
import { de } from './de'

const net = de.netSalary

describe('DE employee netSalary (2025 statutory ESt + Soli)', () => {
  it('returns 0 for zero gross', () => {
    expect(net(0)).toBe(0)
  })

  it('very low earners pay zero ESt — only social contributions reduce gross', () => {
    // €800/mo (9.6k/yr): below Grundfreibetrag (€12 096/yr) → no income tax,
    // only ~21.45% social on full gross
    const expectedSocial = 800 * (0.093 + 0.013 + 0.0855 + 0.023)
    expect(net(800)).toBeCloseTo(800 - expectedSocial, 0)
  })

  it('average earner net at €4 480/mo (Destatis 2024 default)', () => {
    // social = 4480 × 0.106 + 4480 × 0.1085 = 960.96
    // taxableYearly = (4480 − 960.96) × 12 = 42 228.48 → knot-3 formula
    // ESt ≈ 8 041.26/yr; Soli 0 (below 19 950 freigrenze)
    // net ≈ 4480 − 960.96 − 670.10 ≈ 2 848.94
    expect(net(4_480)).toBeCloseTo(2_848.94, 0)
  })

  it('soli kicks in above the income-tax Freigrenze', () => {
    // €10 000/mo: caps bind on RV/AV (BBG €8 050) and KV/PV (BBG €5 512.50).
    // social = 8050 × 0.106 + 5512.50 × 0.1085 = 1 451.41
    // taxableYearly = (10 000 − 1 451.41) × 12 = 102 583.08 → knot-4 (42% marginal)
    // ESt = 0.42 × 102 583.08 − 10 911.92 ≈ 32 172.97
    // Soli 5.5% × 32 172.97 ≈ 1 769.51 → monthlyTax ≈ 2 828.54
    // net ≈ 5 720.05
    expect(net(10_000)).toBeCloseTo(5_720.05, 0)
  })

  it('netSalary is monotonic in gross', () => {
    for (const [a, b] of [
      [1_000, 2_000],
      [2_000, 4_000],
      [4_000, 8_000],
      [8_000, 16_000],
    ]) {
      expect(net(b)).toBeGreaterThan(net(a))
    }
  })
})

describe('DE Freiberufler netSalary', () => {
  const fb = de.contractor!.modes.find((m) => m.key === 'freiberufler')!

  it('returns 0 for zero revenue', () => {
    expect(fb.netSalary(0)).toBe(0)
  })

  it('keeps more cash than an employee on the same monthly figure', () => {
    // Liberal professions skip RV (9.3%) + AV (1.3%) entirely and get the 20%
    // expense lump, so headline cash net is higher — at the trade-off of zero
    // accrual in the gesetzliche Rente. The Freiberufler must build their own
    // retirement separately (via Rürup, brokerage, etc.).
    expect(fb.netSalary(4_480)).toBeGreaterThan(net(4_480))
  })

  it('at very high revenue, ESt + Soli + private KV erode the lump-sum advantage', () => {
    // €15 000/mo revenue: 20% expenses still help, but profit lands in the 42%
    // marginal bracket and Soli applies. Freiberufler should be solidly profitable
    // (>50% take-home).
    expect(fb.netSalary(15_000)).toBeGreaterThan(7_000)
    expect(fb.netSalary(15_000)).toBeLessThan(15_000)
  })
})
