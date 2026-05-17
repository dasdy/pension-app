import type { InfoContent } from '../info'

export interface CurrencyDef {
  /** ISO 4217 code, e.g. 'CZK', 'GBP' */
  code: string
  /** Display symbol, e.g. 'Kč', '£' */
  symbol: string
  /** Whether the symbol sits before or after the amount */
  symbolPosition: 'prefix' | 'suffix'
  /** BCP-47 locale used for `Intl.NumberFormat` grouping/decimal separators */
  locale: string
}

export interface ProductDef {
  /** Stable key used in `state.products[key]`. Unique within a country. */
  key: string
  /** Full display name (used in input labels) */
  name: string
  /** Compact label (used in legends, pie slices, tables) */
  shortName: string
  /** Theme colour for charts */
  accent: string
  /** Default monthly contribution shown on first load */
  defaultMonthly: number
  /** Default expected annual return (decimal) */
  defaultReturnRate: number
  /** Default withdrawal/product tax (decimal) */
  defaultTaxRate: number
  /** Weight used when the investment-rate slider rescales contributions */
  defaultAllocationShare: number
  /** Short note shown beneath the input row */
  note: string
  /** Popover content for the product name */
  info: InfoContent
  /** Optional override for the return-rate popover (falls back to generic INFO.returnRate) */
  infoReturnRate?: InfoContent
  /** Optional override for the withdrawal-tax popover (falls back to generic INFO.withdrawTax) */
  infoWithdrawTax?: InfoContent
  /**
   * Optional state subsidy / employer match added on top of the user's `monthly`.
   * Returns the bonus amount (per month). The total contribution into the pot is
   * `monthly + bonus(monthly)`.
   */
  bonus?: (monthly: number) => number
}

export interface CountryProfile {
  /** Short, stable id used in URLs and localStorage (e.g. 'cz', 'uk') */
  id: string
  /** Display name for the country switcher */
  name: string
  /** Optional flag emoji for the switcher */
  flag?: string
  currency: CurrencyDef
  demographics: {
    currentAge: number
    retireAge: number
    lifeExpectancy: number
  }
  income: {
    grossSalaryMonthly: number
    necessaryExpensesMonthly: number
    statePensionMonthly: number
  }
  inflationAnnual: number
  retirementReturnAnnual: number
  /** Pure payroll function: gross monthly → net monthly */
  netSalary: (gross: number) => number
  /** Short description of how `netSalary` works (rendered under the Net widget) */
  payrollBreakdownNote: string
  /** Ordered list of products available in this country */
  products: ProductDef[]
  /** Net monthly bands for the living-standard gauge (today's currency) */
  livingStandardsMonthly: {
    modest: number
    middle: number
    comfortable: number
    ceiling: number
  }
  /** Label for the state-pension input row (e.g. 'důchod', 'State Pension') */
  statePensionLabel: string
  /** Provider name for the state-pension info panel (e.g. 'ČSSZ', 'DWP') */
  statePensionProvider: string
}
