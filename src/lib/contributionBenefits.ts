import { getCountry } from './countries'
import { cumulativeInflationFactor } from './inflation'
import type {
  ContributionBenefitsProfile,
  CountryProfile,
  EmployerMatchDef,
  StateSubsidyDef,
  TaxDeductionPool,
  TaxDeductionPoolCapCtx,
} from './countries/types'
import type { AppState, ProductKey } from './types'

export type {
  ContributionBenefitsProfile,
  EmployerMatchDef,
  StateSubsidyDef,
  StateSubsidyKind,
  TaxDeductionPool,
} from './countries/types'

export interface ProductBenefitBreakdown {
  ownMonthly: number
  stateBonusMonthly: number
  employerMatchMonthly: number
  taxRefundMonthly: number
  totalInPotMonthly: number
  /** User's own contribution (out-of-pocket before tax savings) */
  outOfPocketMonthly: number
}

export interface DeductionPoolUtilization {
  poolId: string
  annualCap: number
  used: number
  estimatedRefundAnnual: number
  marginalRate: number
  byProduct: Record<ProductKey, { ownAnnual: number; deductibleAnnual: number }>
}

export interface YearBenefits {
  byProduct: Record<ProductKey, ProductBenefitBreakdown>
  pools: DeductionPoolUtilization[]
}

function benefitsProfile(country: CountryProfile): ContributionBenefitsProfile | undefined {
  return country.contributionBenefits
}

function contribScaleFactor(state: AppState, yearOffset: number): number {
  if (!state.scaleContributionsWithInflation) return 1
  return cumulativeInflationFactor(state, getCountry(state.countryId), yearOffset)
}

function salaryNominalAtAge(state: AppState, age: number): number {
  const y = Math.max(0, age - state.currentAge)
  const country = getCountry(state.countryId)
  const f = state.scaleSalaryWithInflation ? cumulativeInflationFactor(state, country, y) : 1
  return state.salary * f
}

function stateSubsidyMonthly(
  def: StateSubsidyDef,
  monthlyScaled: number,
  capScale: number,
  marginalRate: number,
): number {
  switch (def.kind.type) {
    case 'dpsBand': {
      const k = def.kind
      if (monthlyScaled < k.minMonthly) return 0
      return Math.min(
        k.maxMonthlyBonus,
        k.rate * Math.min(k.maxBandMonthly, monthlyScaled - k.minMonthly),
      )
    }
    case 'annualDeposit': {
      const k = def.kind
      const capMult = k.inflationLinkedCaps ? capScale : 1
      const maxDep = k.maxEligibleDepositAnnual * capMult
      const maxSub = k.maxAnnualSubsidy * capMult
      const eligibleAnnual = Math.min(monthlyScaled * 12, maxDep)
      const subsidyAnnual = Math.min(maxSub, eligibleAnnual * k.rate)
      return subsidyAnnual / 12
    }
    case 'pensionRelief': {
      const k = def.kind
      if (marginalRate <= 0 || marginalRate >= 1) return 0
      const capMult = k.inflationLinkedCap ? capScale : 1
      const maxAnnual =
        k.maxAnnualContribution != null ? k.maxAnnualContribution * capMult : Infinity
      const eligibleAnnual = Math.min(monthlyScaled * 12, maxAnnual)
      const reliefAnnual = (eligibleAnnual * marginalRate) / (1 - marginalRate)
      return reliefAnnual / 12
    }
  }
}

function employerMatchMonthly(
  def: EmployerMatchDef,
  state: AppState,
  age: number,
  capScale: number,
): number {
  const em = state.employerMatches?.[def.productKey]
  if (!em?.enabled) return 0
  let match: number
  if (def.basis === 'employeeContribution') {
    const own = (state.products[def.productKey]?.monthly ?? 0) * capScale
    match = own * em.matchRate
  } else {
    const gross = salaryNominalAtAge(state, age)
    match = gross * em.matchRate
  }
  if (def.maxMonthly != null) match = Math.min(match, def.maxMonthly * capScale)
  return Math.max(0, match)
}

function resolvePoolCap(
  pool: TaxDeductionPool,
  ctx: { grossMonthly: number; state: AppState; capScale: number },
): number {
  if (typeof pool.annualCap === 'function') return pool.annualCap(ctx)
  return pool.annualCap * (pool.inflationLinkedCap ? ctx.capScale : 1)
}

function netEmploymentMonthly(
  country: CountryProfile,
  state: AppState,
  grossMonthly: number,
): number {
  if (state.contractorMode && country.contractor) {
    const mode = country.contractor.modes.find((m) => m.key === state.contractorMode)
    if (mode) return mode.netSalary(grossMonthly)
  }
  return country.netSalary(grossMonthly)
}

function resolveGlobalDeductionCap(
  profile: ContributionBenefitsProfile,
  country: CountryProfile,
  state: AppState,
  grossMonthly: number,
  capScale: number,
): number | null {
  const ctx: TaxDeductionPoolCapCtx = { grossMonthly, state, capScale }
  let cap = Infinity
  if (profile.maxTotalDeductibleAnnual != null) {
    const raw = profile.maxTotalDeductibleAnnual
    const fixed =
      typeof raw === 'function'
        ? raw(ctx)
        : raw * (profile.maxTotalDeductibleInflationLinked ? capScale : 1)
    cap = Math.min(cap, fixed)
  }
  if (profile.maxDeductibleFractionOfNetIncome != null && grossMonthly > 0) {
    const netAnnual = netEmploymentMonthly(country, state, grossMonthly) * 12
    cap = Math.min(cap, netAnnual * profile.maxDeductibleFractionOfNetIncome)
  }
  return cap === Infinity ? null : Math.max(0, cap)
}

function allocatePool(
  pool: TaxDeductionPool,
  ownAnnualByKey: Record<ProductKey, number>,
  cap: number,
): { deductibleByKey: Record<ProductKey, number>; totalDeductible: number } {
  const eligible = pool.eligibleKeys.filter((k) => (ownAnnualByKey[k] ?? 0) > 0)
  const totalOwn = eligible.reduce((a, k) => a + (ownAnnualByKey[k] ?? 0), 0)
  const deductibleByKey: Record<ProductKey, number> = {}
  if (totalOwn <= 0) {
    for (const k of pool.eligibleKeys) deductibleByKey[k] = 0
    return { deductibleByKey, totalDeductible: 0 }
  }
  const totalDeductible = Math.min(cap, totalOwn)
  if (pool.allocation === 'proRata') {
    for (const k of pool.eligibleKeys) {
      const own = ownAnnualByKey[k] ?? 0
      deductibleByKey[k] = totalDeductible * (own / totalOwn)
    }
  } else {
    let remaining = totalDeductible
    for (const k of pool.eligibleKeys) {
      const own = ownAnnualByKey[k] ?? 0
      const d = Math.min(own, remaining)
      deductibleByKey[k] = d
      remaining -= d
    }
  }
  return { deductibleByKey, totalDeductible }
}

/** Monthly state bonus for a product (legacy `bonus` or configured subsidy).
 * Shared subsidies (array `productKey`) are NOT resolved here — their bonus
 * depends on the sum of contributions across the listed products, which only
 * `resolveYearBenefits` has visibility into. This function returns 0 for those;
 * the shared bonus is allocated in `resolveYearBenefits` after the per-product pass. */
export function productStateBonus(
  country: CountryProfile,
  productKey: ProductKey,
  monthlyScaled: number,
  capScale: number,
  marginalRate = 0,
): number {
  const profile = benefitsProfile(country)
  if (profile?.stateSubsidies) {
    const def = profile.stateSubsidies.find(
      (s) => !Array.isArray(s.productKey) && s.productKey === productKey,
    )
    if (def) return stateSubsidyMonthly(def, monthlyScaled, capScale, marginalRate)
  }
  const p = country.products.find((x) => x.key === productKey)
  return p?.bonus ? p.bonus(monthlyScaled) : 0
}

/** Monthly employer match for a product. */
export function productEmployerMatch(
  country: CountryProfile,
  state: AppState,
  productKey: ProductKey,
  age: number,
  capScale: number,
): number {
  const profile = benefitsProfile(country)
  const def = profile?.employerMatches?.find((m) => m.productKey === productKey)
  if (!def) return 0
  return employerMatchMonthly(def, state, age, capScale)
}

export function resolveYearBenefits(state: AppState, yearOffset: number): YearBenefits | null {
  const country = getCountry(state.countryId)
  const profile = benefitsProfile(country)
  if (!profile) return null

  const capScale = contribScaleFactor(state, yearOffset)
  const age = state.currentAge + yearOffset
  const gross = salaryNominalAtAge(state, age)
  const marginalRate = profile.marginalTaxRate(gross, state)

  const byProduct: Record<ProductKey, ProductBenefitBreakdown> = {}
  const ownAnnualByKey: Record<ProductKey, number> = {}

  for (const p of country.products) {
    const row = state.products[p.key]
    const ownMonthly = (row?.monthly ?? 0) * capScale
    ownAnnualByKey[p.key] = ownMonthly * 12
    const stateBonusMonthly = productStateBonus(country, p.key, ownMonthly, capScale, marginalRate)
    const employerMatchMonthlyVal = productEmployerMatch(country, state, p.key, age, capScale)
    byProduct[p.key] = {
      ownMonthly,
      stateBonusMonthly,
      employerMatchMonthly: employerMatchMonthlyVal,
      taxRefundMonthly: 0,
      totalInPotMonthly: ownMonthly + stateBonusMonthly + employerMatchMonthlyVal,
      outOfPocketMonthly: ownMonthly,
    }
  }

  for (const def of profile.stateSubsidies ?? []) {
    if (!Array.isArray(def.productKey)) continue
    const keys = def.productKey
    let ownSum = 0
    for (const k of keys) ownSum += byProduct[k]?.ownMonthly ?? 0
    if (ownSum <= 0) continue
    const sharedBonus = stateSubsidyMonthly(def, ownSum, capScale, marginalRate)
    for (const k of keys) {
      const share = (byProduct[k]?.ownMonthly ?? 0) / ownSum
      const portion = sharedBonus * share
      const row = byProduct[k]
      if (row) {
        row.stateBonusMonthly += portion
        row.totalInPotMonthly += portion
      }
    }
  }

  interface PoolAlloc {
    pool: TaxDeductionPool
    resolvedCap: number
    deductibleByKey: Record<ProductKey, number>
    totalDeductible: number
  }
  const poolAllocs: PoolAlloc[] = []
  for (const pool of profile.taxDeductionPools ?? []) {
    const resolvedCap = resolvePoolCap(pool, { grossMonthly: gross, state, capScale })
    const { deductibleByKey, totalDeductible } = allocatePool(pool, ownAnnualByKey, resolvedCap)
    poolAllocs.push({ pool, resolvedCap, deductibleByKey, totalDeductible })
  }

  const totalDeductibleAll = poolAllocs.reduce((a, p) => a + p.totalDeductible, 0)
  const globalCap = resolveGlobalDeductionCap(profile, country, state, gross, capScale)
  if (globalCap != null && totalDeductibleAll > globalCap && totalDeductibleAll > 0) {
    const scale = globalCap / totalDeductibleAll
    for (const alloc of poolAllocs) {
      alloc.totalDeductible *= scale
      for (const k of alloc.pool.eligibleKeys) {
        alloc.deductibleByKey[k] = (alloc.deductibleByKey[k] ?? 0) * scale
      }
    }
  }

  const pools: DeductionPoolUtilization[] = []
  for (const alloc of poolAllocs) {
    const { pool, resolvedCap, deductibleByKey, totalDeductible } = alloc
    const estimatedRefundAnnual = totalDeductible * marginalRate
    const byProductPool: DeductionPoolUtilization['byProduct'] = {}
    for (const k of pool.eligibleKeys) {
      byProductPool[k] = {
        ownAnnual: ownAnnualByKey[k] ?? 0,
        deductibleAnnual: deductibleByKey[k] ?? 0,
      }
    }
    for (const k of pool.eligibleKeys) {
      const share = totalDeductible > 0 ? (deductibleByKey[k] ?? 0) / totalDeductible : 0
      const refundMonthly = (estimatedRefundAnnual * share) / 12
      const row = byProduct[k]
      if (row) {
        row.taxRefundMonthly += refundMonthly
        row.totalInPotMonthly += refundMonthly
      }
    }
    pools.push({
      poolId: pool.id,
      annualCap: resolvedCap,
      used: totalDeductible,
      estimatedRefundAnnual,
      marginalRate,
      byProduct: byProductPool,
    })
  }

  return { byProduct, pools }
}

/** Total monthly inflow to a product's pot (own + subsidies + match + tax reinvest). */
export function effectiveMonthlyInPot(
  state: AppState,
  productKey: ProductKey,
  monthlyScaled: number,
  yearOffset: number,
): number {
  const country = getCountry(state.countryId)
  if (!benefitsProfile(country)) {
    const p = country.products.find((x) => x.key === productKey)
    const bonus = p?.bonus ? p.bonus(monthlyScaled) : 0
    return monthlyScaled + bonus
  }
  const benefits = resolveYearBenefits(state, yearOffset)
  return benefits?.byProduct[productKey]?.totalInPotMonthly ?? monthlyScaled
}

/** State + employer bonuses only (excludes tax reinvestment). */
export function externalBonusMonthly(
  state: AppState,
  productKey: ProductKey,
  monthlyScaled: number,
  yearOffset: number,
): number {
  const country = getCountry(state.countryId)
  if (!benefitsProfile(country)) {
    const p = country.products.find((x) => x.key === productKey)
    return p?.bonus ? p.bonus(monthlyScaled) : 0
  }
  const b = resolveYearBenefits(state, yearOffset)?.byProduct[productKey]
  if (!b) return 0
  return b.stateBonusMonthly + b.employerMatchMonthly
}

export function deductionPoolUtilization(
  state: AppState,
  yearOffset = 0,
): DeductionPoolUtilization[] {
  return resolveYearBenefits(state, yearOffset)?.pools ?? []
}

export function defaultEmployerMatches(country: CountryProfile): AppState['employerMatches'] {
  const profile = country.contributionBenefits
  if (!profile?.employerMatches?.length) return {}
  const out: NonNullable<AppState['employerMatches']> = {}
  for (const m of profile.employerMatches) {
    out[m.productKey] = {
      enabled: m.enabledByDefault ?? false,
      matchRate: m.defaultMatchRate,
    }
  }
  return out
}

/** Annual out-of-pocket (own contributions only) for findBestProduct denominator. */
export function annualOutOfPocketForYear(state: AppState, yearOffset: number): number {
  const country = getCountry(state.countryId)
  const capScale = contribScaleFactor(state, yearOffset)
  if (!benefitsProfile(country)) {
    let t = 0
    for (const p of country.products) {
      t += (state.products[p.key]?.monthly ?? 0) * capScale * 12
    }
    return t
  }
  const benefits = resolveYearBenefits(state, yearOffset)
  if (!benefits) return 0
  return Object.values(benefits.byProduct).reduce((a, b) => a + b.outOfPocketMonthly * 12, 0)
}

/** Per-product annual out-of-pocket at year offset. */
export function annualOutOfPocketPerProduct(
  state: AppState,
  yearOffset: number,
): Record<ProductKey, number> {
  const country = getCountry(state.countryId)
  const capScale = contribScaleFactor(state, yearOffset)
  const out: Record<ProductKey, number> = {}
  if (!benefitsProfile(country)) {
    for (const p of country.products) {
      out[p.key] = (state.products[p.key]?.monthly ?? 0) * capScale * 12
    }
    return out
  }
  const benefits = resolveYearBenefits(state, yearOffset)
  for (const p of country.products) {
    out[p.key] = (benefits?.byProduct[p.key]?.outOfPocketMonthly ?? 0) * 12
  }
  return out
}
