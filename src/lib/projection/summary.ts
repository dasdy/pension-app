import { getCountry } from '../countries'
import { cumulativeInflationFactor } from '../inflation'
import type { AppState, PickedSummary, ProductKey, Summary } from '../types'
import { netSalary, totalMonthlyContrib } from './contributions'
import { simulate } from './simulate'
import {
  afterTaxMonthlyFromPlannedReal,
  statePensionMonthlyNominalAtRetire,
  statePensionMonthlyReal,
} from './withdrawal'

export function summary(s: AppState): Summary {
  const country = getCountry(s.countryId)
  const sim = simulate(s)
  const yearsToRetire = Math.max(0, s.retireAge - s.currentAge)
  const yearsInRetirement = Math.max(1, s.lifeExp - s.retireAge)

  const atRetire =
    sim.series.find((r) => r.age === s.retireAge) ?? sim.series[sim.series.length - 1]
  const portfolioNom = atRetire.total
  // Real-constant policy: headline "gross monthly" is the first-year nominal draw at retirement
  // (= planned real monthly × inflation factor to retirement). In subsequent years the nominal
  // payment grows with inflation so real spending stays constant — see simulate.
  // Note: this is the value *at* the retirement boundary; the simulate loop escalates each draw
  // by (1+inflRate)^(1/12), so the first month actually paid is one inflation-step higher than
  // this headline. The gap is sub-one-month of inflation (cosmetic) and the boundary value is the
  // cleaner thing to display, so we intentionally don't shift it forward a month.
  const monthlyGrossNom = sim.plannedAnnualDrawFirstYear / 12
  const inflMult = cumulativeInflationFactor(s, country, yearsToRetire)

  // Real-mode income: today's purchasing power throughout retirement (real-constant draw policy).
  // Effective tax is weighted by where lifetime gross draws actually came from — so
  // sequencing strategies that drain heavily-taxed products first show a lower lifetime
  // tax than pro-rata, and vice versa.
  // Bracket-aware countries (B5): derive after-tax income from the realised effective
  // net rate so the income headline agrees with the progressive lifetime tax. Flat-rate
  // countries (effectiveWithdrawalNetRate undefined) keep the share-weighted computation.
  const afterTaxReal =
    sim.effectiveWithdrawalNetRate !== undefined
      ? sim.plannedMonthlyReal * sim.effectiveWithdrawalNetRate
      : afterTaxMonthlyFromPlannedReal(s, sim.plannedMonthlyReal, sim.grossDrawsByProductReal)
  const stateReal = statePensionMonthlyReal(s)
  const totalMonthlyReal = afterTaxReal + stateReal

  // Nominal-mode income: amounts at the start of retirement (first-year private draw + escalated state).
  const afterTaxNom = afterTaxReal * inflMult
  const stateNom = statePensionMonthlyNominalAtRetire(s, yearsToRetire)
  const totalMonthlyNom = afterTaxNom + stateNom

  let totalContribMonthly = 0
  const fvByProduct: Record<ProductKey, number> = {}
  for (const p of country.products) {
    const row = s.products[p.key]
    fvByProduct[p.key] = atRetire.balances[p.key]
    totalContribMonthly += row.monthly
  }

  const portfolioReal = portfolioNom / inflMult
  const fvByProductReal: Record<ProductKey, number> = {}
  for (const k of Object.keys(fvByProduct)) fvByProductReal[k] = fvByProduct[k] / inflMult

  return {
    yearsToRetire,
    yearsInRetirement,
    totalContribMonthly,
    stateContribCum: sim.stateContribCum,
    portfolioNom,
    monthlyGrossNom,
    afterTaxNom,
    stateNom,
    totalMonthlyNom,
    fvByProduct,
    portfolioReal,
    afterTaxReal,
    stateReal: s.statePension,
    totalMonthlyReal,
    fvByProductReal,
    grossDrawsByProductNom: sim.grossDrawsByProductNom,
    grossDrawsByProductReal: sim.grossDrawsByProductReal,
    lifetimeFeesNom: sim.lifetimeFeesNom,
    lifetimeFeesReal: sim.lifetimeFeesNom / inflMult,
    lifetimeWithdrawalTaxNom: sim.lifetimeWithdrawalTaxNom,
    lifetimeWithdrawalTaxReal: sim.lifetimeWithdrawalTaxNom / inflMult,
    depletionAge: sim.depletionAge,
    series: sim.series,
  }
}

export function retirementIncomeForRatio(state: AppState, summaryV: Summary): number {
  return state.realMode ? summaryV.totalMonthlyReal : summaryV.totalMonthlyNom
}

export function baselineNetForReplacement(state: AppState, summaryV: Summary): number {
  const netNow = netSalary(state, state.salary)
  if (state.realMode) return netNow
  if (state.scaleSalaryWithInflation) {
    const country = getCountry(state.countryId)
    const grossRet =
      state.salary * cumulativeInflationFactor(state, country, summaryV.yearsToRetire)
    return netSalary(state, grossRet)
  }
  return netNow
}

export function replacementRatio(state: AppState, summaryV: Summary): number {
  const ri = retirementIncomeForRatio(state, summaryV)
  const bn = baselineNetForReplacement(state, summaryV)
  return bn > 0 ? ri / bn : 0
}

/**
 * Today's-money monthly spend the user is targeting, per `fiTargetMode`:
 * lean ⇒ necessary expenses only; lifestyle ⇒ current take-home (net − contributions).
 * Drives both the FI target and the goal-seek default.
 */
export function spendTargetMonthly(state: AppState): number {
  if (state.fiTargetMode === 'lean') return state.necessaryExpenses
  return Math.max(0, netSalary(state, state.salary) - totalMonthlyContrib(state))
}

export function yearsUntilFI(
  state: AppState,
  summaryV: Summary,
): { years: number | null; target: number } {
  const country = getCountry(state.countryId)
  const target = spendTargetMonthly(state) * 12 * 25
  if (target <= 0) return { years: null, target }

  const maxAge = state.retireAge
  for (const pt of summaryV.series) {
    if (pt.age > maxAge) break
    const yearOffset = pt.age - state.currentAge
    const deflator = cumulativeInflationFactor(state, country, yearOffset)
    const balanceReal = pt.total / deflator
    if (balanceReal >= target) return { years: yearOffset, target }
  }
  return { years: null, target }
}

/**
 * Coast-FIRE: have you already saved enough that, with **zero further
 * contributions**, your existing balances still coast to the FI target by
 * retirement? Re-runs the projection on a clone with every product's monthly
 * contribution set to 0 and employer matches disabled — so own deposits, state
 * bonuses, reinvested refunds, and matches all stop, leaving only growth on the
 * `initialBalance` already in each pot. The FI `target` is unchanged from
 * `yearsUntilFI`: it's derived from today's spending and doesn't depend on
 * whether you keep saving, so Coast-FIRE asks "is the same number already in
 * reach without me?". Returns the age the coasting balance first clears the
 * target (capped at `retireAge`), or `reached:false`/`age:null` when it never
 * does — meaning ongoing saving is still required.
 */
export function coastFI(
  state: AppState,
  summaryV: Summary,
): { reached: boolean; age: number | null; target: number } {
  const { target } = yearsUntilFI(state, summaryV)
  if (target <= 0) return { reached: false, age: null, target }

  const country = getCountry(state.countryId)
  const coastState: AppState = {
    ...state,
    products: Object.fromEntries(
      Object.entries(state.products).map(([k, p]) => [k, { ...p, monthly: 0 }]),
    ),
    employerMatches: Object.fromEntries(
      Object.entries(state.employerMatches).map(([k, m]) => [k, { ...m, enabled: false }]),
    ),
  }

  const coastSummary = summary(coastState)
  for (const pt of coastSummary.series) {
    if (pt.age > state.retireAge) break
    const yearOffset = pt.age - state.currentAge
    const deflator = cumulativeInflationFactor(state, country, yearOffset)
    const balanceReal = pt.total / deflator
    if (balanceReal >= target) return { reached: true, age: pt.age, target }
  }
  return { reached: false, age: null, target }
}

/**
 * Gross monthly draw to *display* for the active mode. The drawdown policy is
 * real-constant, so the planned real draw is identical in every retirement year:
 * real mode therefore deflates the first-year nominal draw by the single
 * retirement-date inflation factor (a constant), NOT by each row's age — deflating
 * per age would wrongly show real spending shrinking over retirement. Nominal mode
 * returns the first-year figure, matching the headline KPI. Shared by DashboardView,
 * LifeRoadmap, and IncomeWaterfall so this convention can't drift between them.
 */
export function plannedGrossDrawMonthly(s: AppState, summaryV: Summary): number {
  if (!s.realMode) return summaryV.monthlyGrossNom
  const country = getCountry(s.countryId)
  return summaryV.monthlyGrossNom / cumulativeInflationFactor(s, country, summaryV.yearsToRetire)
}

export function pick(s: AppState, summaryV: Summary): PickedSummary {
  if (s.realMode) {
    return {
      portfolio: summaryV.portfolioReal,
      afterTax: summaryV.afterTaxReal,
      state: summaryV.stateReal,
      total: summaryV.totalMonthlyReal,
      fvByProduct: summaryV.fvByProductReal,
      depletionAge: summaryV.depletionAge,
      series: summaryV.series.map((pt) => {
        const country = getCountry(s.countryId)
        const d = cumulativeInflationFactor(s, country, pt.age - s.currentAge)
        return {
          ...pt,
          total: pt.total / d,
          balances: Object.fromEntries(Object.entries(pt.balances).map(([k, v]) => [k, v / d])),
          ...(pt.annualInvested != null ? { annualInvested: pt.annualInvested / d } : {}),
          ...(pt.salaryGrossMonthly != null
            ? { salaryGrossMonthly: pt.salaryGrossMonthly / d }
            : {}),
          ...(pt.draws != null
            ? {
                draws: Object.fromEntries(Object.entries(pt.draws).map(([k, v]) => [k, v / d])),
              }
            : {}),
        }
      }),
    }
  }
  return {
    portfolio: summaryV.portfolioNom,
    afterTax: summaryV.afterTaxNom,
    state: summaryV.stateNom,
    total: summaryV.totalMonthlyNom,
    fvByProduct: summaryV.fvByProduct,
    depletionAge: summaryV.depletionAge,
    series: summaryV.series,
  }
}
