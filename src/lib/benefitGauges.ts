import { getCountry } from './countries'
import { resolveYearBenefits } from './contributionBenefits'
import { msg, type MsgDescriptor } from './msg'
import type { AppState } from './types'

export interface BenefitGaugeRow {
  id: string
  /** Short label, e.g. "Tax-deduction pool" or "DPS bonus". */
  label: MsgDescriptor
  /**
   * `deduction` = a tax-deductible contribution pool (filling it earns a
   * marginal-rate refund); `subsidy` = a direct state co-pay you capture by
   * contributing into a target band (filling it is free money left on the table
   * if short).
   */
  kind: 'deduction' | 'subsidy'
  /** Annual money currently used (pool) or captured (subsidy), today's basis. */
  used: number
  /** Annual cap / maximum in the same basis. */
  cap: number
  /** `used / cap` as a 0–100 percentage, clamped. */
  fillPct: number
  /** Estimated annual tax refund for a deduction pool; 0 for subsidies. */
  refundAnnual: number
}

function clampPct(used: number, cap: number): number {
  if (cap <= 0) return 0
  return Math.max(0, Math.min(100, (used / cap) * 100))
}

/**
 * "Are you leaving country benefits on the table?" — turns the active country's
 * contribution-benefit caps into fill gauges from this year's contributions.
 * Driven entirely by `CountryProfile.contributionBenefits` (no hard-coded
 * country), so it's most useful for CZ (the shared 48k deduction pool + the DPS
 * 340 Kč/mo state-bonus band + the savings subsidy) but works for any profile
 * that defines deduction pools or capped state subsidies. Evaluated at year 0,
 * so amounts are in today's money and independent of the real/nominal toggle.
 * Pure: reads only `resolveYearBenefits` + the profile definitions.
 */
export function benefitGauges(state: AppState): BenefitGaugeRow[] {
  const benefits = resolveYearBenefits(state, 0)
  if (!benefits) return []
  const country = getCountry(state.countryId)
  const profile = country.contributionBenefits
  if (!profile) return []

  const productByKey = new Map(country.products.map((p) => [p.key, p]))
  const rows: BenefitGaugeRow[] = []

  // Tax-deduction pools: how much of the shared annual cap your eligible
  // contributions actually deduct, and the refund that earns.
  for (const pool of benefits.pools) {
    if (!(pool.annualCap > 0) || !Number.isFinite(pool.annualCap)) continue
    rows.push({
      id: `pool:${pool.poolId}`,
      label: msg('charts:benefitGauges.deductionPool'),
      kind: 'deduction',
      used: pool.used,
      cap: pool.annualCap,
      fillPct: clampPct(pool.used, pool.annualCap),
      refundAnnual: pool.estimatedRefundAnnual,
    })
  }

  // State subsidies with a finite "capture" ceiling (the DPS band, the savings
  // deposit subsidy). `pensionRelief` is a marginal-rate gross-up with no fixed
  // bonus cap, so it has no fill gauge.
  for (const def of profile.stateSubsidies ?? []) {
    let capAnnual: number
    if (def.kind.type === 'dpsBand') capAnnual = def.kind.maxMonthlyBonus * 12
    else if (def.kind.type === 'annualDeposit') capAnnual = def.kind.maxAnnualSubsidy
    else continue
    if (!(capAnnual > 0)) continue

    const keys = Array.isArray(def.productKey) ? def.productKey : [def.productKey]
    let capturedMonthly = 0
    for (const k of keys) capturedMonthly += benefits.byProduct[k]?.stateBonusMonthly ?? 0
    const usedAnnual = capturedMonthly * 12
    const product = productByKey.get(keys[0])
    const label = product
      ? msg('charts:benefitGauges.productBonus', { product: msg(product.shortNameKey) })
      : msg('charts:benefitGauges.stateBonus')

    rows.push({
      id: `subsidy:${keys.join('+')}`,
      label,
      kind: 'subsidy',
      used: usedAnnual,
      cap: capAnnual,
      fillPct: clampPct(usedAnnual, capAnnual),
      refundAnnual: 0,
    })
  }

  return rows
}
