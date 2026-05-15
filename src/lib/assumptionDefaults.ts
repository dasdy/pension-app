import type { ProductConfig, ProductKey } from './types'

/**
 * Single source for baseline scenario numbers (defaults shown on first load / after reset).
 * Adjust assumptions here; `defaultState()` and charts consume these exports.
 */
const products = {
  stocks: { monthly: 1800, returnRate: 0.07, taxRate: 0.0, note: '0% if held 3+ years' },
  dip: { monthly: 900, returnRate: 0.06, taxRate: 0.0, note: 'Deductible up to 48 000 Kč/yr (combined)' },
  dps: { monthly: 700, returnRate: 0.04, taxRate: 0.0, note: 'State contrib. up to 340 Kč/mo' },
  savings: { monthly: 400, returnRate: 0.025, taxRate: 0.0, note: '10% state subsidy, max 2 000 Kč/yr' },
  insurance: { monthly: 200, returnRate: 0.03, taxRate: 0.0, note: 'Deductible up to 48 000 Kč/yr (combined)' },
  deposits: { monthly: 500, returnRate: 0.02, taxRate: 0.15, note: '15% tax on interest' },
} satisfies Record<ProductKey, ProductConfig>

const productAllocationMix = {
  stocks: 0.4,
  dip: 0.2,
  dps: 0.15,
  savings: 0.1,
  insurance: 0.05,
  deposits: 0.1,
} satisfies Record<ProductKey, number>

export const ASSUMPTION_DEFAULTS = {
  /** Long-run CPI-style rate (annual, decimal) */
  inflationAnnual: 0.025,
  /** Drawdown-phase portfolio return (annual, decimal) */
  retirementReturnAnnual: 0.03,

  demographics: {
    currentAge: 20,
    /** Pension / retirement age */
    retireAge: 53,
    lifeExpectancy: 80,
  },

  incomeKc: {
    /** Illustrative average gross monthly salary */
    grossSalaryMonthly: 58_000,
    necessaryExpensesMonthly: 20_500,
    /** ČSSZ old-age pension in today’s money */
    statePensionMonthly: 21_000,
  },

  /** Czech single-person net benchmarks for the living-standard gauge (today’s Kč; escalated in nominal mode). */
  livingStandardsMonthlyKc: {
    modest: 22_000,
    middle: 35_000,
    comfortable: 50_000,
    ceiling: 70_000,
  },

  /**
   * Simplified Czech payroll → gross/net used in `calc.netSalary`.
   * Not the full statutory schedule; tuned for UI defaults.
   */
  payroll: {
    socialInsuranceRate: 0.071,
    healthInsuranceRate: 0.045,
    incomeTaxThresholdMonthlyKc: 140_000,
    incomeTaxRateLow: 0.15,
    incomeTaxRateHigh: 0.23,
    monthlyTaxCreditKc: 2_570,
  },

  products,
  productAllocationMix,
} as const

/** Shorthand: default product rows (contributions, expected return, withholding / product tax). */
export const DEFAULT_PRODUCTS: Record<ProductKey, ProductConfig> = { ...products }

/** Shorthand: weights used when scaling contributions from a target % of net. */
export const DEFAULT_PRODUCT_ALLOCATION_MIX: Record<ProductKey, number> = { ...productAllocationMix }
