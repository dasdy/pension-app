import { defaultEmployerMatches } from './contributionBenefits'
import { DEFAULT_COUNTRY_ID, getCountry } from './countries'
import { DEFAULT_INVESTMENT_RATE } from './countries/_macro'
import {
  annualInvestedForYear,
  annualInvestedPerProductWithScale,
  annualInvestedWithScale,
  applyInvestmentRate,
  effectiveMonthly,
  netSalary,
  productBonus,
  productsFromCountry,
  totalMonthlyContrib,
} from './projection/contributions'
import { simulate } from './projection/simulate'
import {
  baselineNetForReplacement,
  coastFI,
  pick,
  plannedGrossDrawMonthly,
  replacementRatio,
  retirementIncomeForRatio,
  spendTargetMonthly,
  summary,
  yearsUntilFI,
} from './projection/summary'
import { plannedMonthlyReal, plannedMonthlyRealForMode } from './projection/withdrawal'
import type { AppState } from './types'

// Stable named re-exports — the projection modules are the split-out home of the
// engine (T1.1); this facade keeps `calc` and these symbols as the UI import surface.
export { withdrawalGroups } from './drawdown'
export { contribScaleFactor, salaryNominalAtAge } from './projection/contributions'
export {
  afterTaxMonthlyFromPlannedReal,
  statePensionMonthlyNominalAtRetire,
  statePensionMonthlyReal,
} from './projection/withdrawal'

export function cloneAppState(state: AppState): AppState {
  return structuredClone(state)
}

export function defaultState(countryId: string = DEFAULT_COUNTRY_ID): AppState {
  const c = getCountry(countryId)
  const state: AppState = {
    countryId: c.id,
    currentAge: c.demographics.currentAge,
    retireAge: c.demographics.retireAge,
    lifeExp: c.demographics.lifeExpectancy,
    longevityMode: 'custom',
    salary: c.income.grossSalaryMonthly,
    salaryMode: 'monthly',
    necessaryExpenses: c.income.necessaryExpensesMonthly,
    inflation: c.inflationAnnual,
    retirementReturn: c.retirementReturnAnnual,
    realMode: true,
    statePension: c.income.statePensionMonthly,
    scaleContributionsWithInflation: true,
    scaleSalaryWithInflation: true,
    modelInflationVolatility: true,
    contractorMode: null,
    mcCrisis: { enabled: false, type: 'severe', age: 50 },
    tornadoMode: 'portfolio',
    fiTargetMode: 'lean',
    goalSeekTargetOverride: null,
    withdrawalStrategy: 'taxableFirst',
    withdrawalMode: 'amortized',
    withdrawalRate: 0.04,
    products: productsFromCountry(c),
    employerMatches: defaultEmployerMatches(c),
  }
  applyInvestmentRate(state, DEFAULT_INVESTMENT_RATE)
  return state
}

/**
 * The stable calculation surface consumed across the UI (`calc.summary`,
 * `calc.pick`, `calc.simulate`, …). Each method is a thin binding to a
 * `src/lib/projection/` function; keep this shape stable so callers don't churn.
 */
export const calc = {
  netSalary,
  totalMonthlyContrib,
  setInvestmentRate(state: AppState, fractionOfNet: number): void {
    applyInvestmentRate(state, fractionOfNet)
  },
  productBonus,
  effectiveMonthly,
  annualInvestedForYear,
  annualInvestedWithScale,
  annualInvestedPerProductWithScale,
  plannedMonthlyReal,
  plannedMonthlyRealForMode,
  simulate,
  summary,
  retirementIncomeForRatio,
  baselineNetForReplacement,
  replacementRatio,
  spendTargetMonthly,
  yearsUntilFI,
  coastFI,
  plannedGrossDrawMonthly,
  pick,
}
