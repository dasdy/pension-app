import { withoutState, type TaxBracket } from '../tax'
import { brokerageProduct } from './_eu'
import type { CountryProfile } from './types'

// UK payroll → net (PAYE + NI). Covers all three income-tax bands plus the
// personal-allowance taper above £100k/yr. Not statutory-complete: ignores
// student loan, salary sacrifice, marriage allowance, Scottish bands.
// Personal allowance £12 570/yr; basic 20% up to £50 270; higher 40% to
// £125 140; additional 45% above. PA tapers £1 per £2 over £100 000/yr.
// NI: 8% between primary threshold (£12 570) and UEL (£50 270); 2% above.
const PA_MONTHLY = 1_047.5 // £12 570 / 12
const UEL_MONTHLY = 4_189 // £50 270 / 12
const ADDITIONAL_RATE_MONTHLY = 10_428.33 // £125 140 / 12
const PA_TAPER_START_MONTHLY = 8_333.33 // £100 000 / 12 — PA starts shrinking
const TAX_BASIC = 0.2
const TAX_HIGHER = 0.4
const TAX_ADDITIONAL = 0.45

// Annual ordinary-income schedule for tax-deferred (SIPP / workplace pension)
// withdrawals: personal allowance as a 0%-rate first band, then the three income-tax
// bands on total income. PA taper above £100k and NI (not levied on pensions) are
// omitted for the retirement schedule. Thresholds are inflation-indexed by the engine.
export const UK_RETIREMENT_TAX_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 12_570, rate: 0 },
  { ceiling: 50_270, rate: TAX_BASIC },
  { ceiling: 125_140, rate: TAX_HIGHER },
  { ceiling: Infinity, rate: TAX_ADDITIONAL },
]
const NI_MAIN = 0.08
const NI_UPPER = 0.02
// Class 4 NI (sole-trader) replaces employee NI: 6% main band, 2% above UEL.
// Class 2 NI is largely waived from April 2024 for profits above the small-
// profits threshold, so it's omitted here.
const NI_CLASS4_MAIN = 0.06
const NI_CLASS4_UPPER = 0.02

/** Effective monthly personal allowance after the £100k/yr taper. */
function effectivePaMonthly(gross: number): number {
  if (gross <= PA_TAPER_START_MONTHLY) return PA_MONTHLY
  const taper = (gross - PA_TAPER_START_MONTHLY) * 0.5
  return Math.max(0, PA_MONTHLY - taper)
}

/** Progressive UK income tax across basic / higher / additional bands. */
function incomeTaxUk(gross: number, pa: number): number {
  if (gross <= pa) return 0
  let tax = 0
  const basicBand = Math.min(gross, UEL_MONTHLY) - pa
  if (basicBand > 0) tax += basicBand * TAX_BASIC
  if (gross > UEL_MONTHLY) {
    const higherBand = Math.min(gross, ADDITIONAL_RATE_MONTHLY) - UEL_MONTHLY
    tax += higherBand * TAX_HIGHER
    if (gross > ADDITIONAL_RATE_MONTHLY) {
      tax += (gross - ADDITIONAL_RATE_MONTHLY) * TAX_ADDITIONAL
    }
  }
  return tax
}

function netSalaryUk(gross: number): number {
  if (gross <= 0) return 0
  const pa = effectivePaMonthly(gross)
  const tax = incomeTaxUk(gross, pa)
  // NI uses the fixed £12 570 primary threshold regardless of the PA taper.
  let ni = 0
  if (gross > PA_MONTHLY) {
    const mainBand = Math.min(gross, UEL_MONTHLY) - PA_MONTHLY
    ni += mainBand * NI_MAIN
    if (gross > UEL_MONTHLY) ni += (gross - UEL_MONTHLY) * NI_UPPER
  }
  return Math.max(0, gross - tax - ni)
}

// Stylised sole-trader regime. Treats the salary input as monthly profit (no
// expense deduction — same simplification as the employee model treats gross).
// Same PA taper applies; Class 4 NI replaces employee NI at 6% / 2%.
function netSoleTrader(gross: number): number {
  if (gross <= 0) return 0
  const pa = effectivePaMonthly(gross)
  const tax = incomeTaxUk(gross, pa)
  let ni = 0
  if (gross > PA_MONTHLY) {
    const mainBand = Math.min(gross, UEL_MONTHLY) - PA_MONTHLY
    ni += mainBand * NI_CLASS4_MAIN
    if (gross > UEL_MONTHLY) ni += (gross - UEL_MONTHLY) * NI_CLASS4_UPPER
  }
  return Math.max(0, gross - tax - ni)
}

/**
 * Marginal income-tax rate on the next £ of deductible pension contribution.
 * Captures the "60% trap" between £100 000 and £125 140/yr where the personal
 * allowance taper doubles the effective rate. NI savings are out of scope
 * (assumes relief-at-source, not salary sacrifice).
 */
export function pitMarginalRateUk(grossMonthly: number): number {
  if (grossMonthly <= PA_MONTHLY) return 0
  if (grossMonthly <= UEL_MONTHLY) return TAX_BASIC
  if (grossMonthly <= PA_TAPER_START_MONTHLY) return TAX_HIGHER
  if (grossMonthly <= ADDITIONAL_RATE_MONTHLY) return 0.6 // 40% + £1-PA-lost per £2-earned
  return TAX_ADDITIONAL
}

export const uk: CountryProfile = {
  id: 'uk',
  nameKey: 'countries:uk.name',
  flag: '🇬🇧',
  currency: {
    code: 'GBP',
    symbol: '£',
    symbolPosition: 'prefix',
    locale: 'en-GB',
  },
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 81 },
  // Macro defaults: ONS ASHE 2024 median FT gross; UK CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 3_120,
    necessaryExpensesMonthly: 1_500,
    statePensionMonthly: 950,
  },
  inflationAnnual: 0.028,
  inflationVolatility: { sigma: 0.018, persistence: 0.55 },
  retirementReturnAnnual: 0.03,
  retirementTaxBrackets: UK_RETIREMENT_TAX_BRACKETS,
  netSalary: netSalaryUk,
  payrollBreakdownNoteKey: 'countries:uk.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:uk.contractor.checkboxLabel',
    modes: [
      {
        key: 'sole-trader',
        labelKey: 'countries:uk.contractor.modes.sole-trader.label',
        netSalary: netSoleTrader,
        breakdownNote: { key: 'countries:uk.contractor.modes.sole-trader.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:uk.statePensionLabel',
  statePensionLabelGloss: 'statePensionUk',
  statePensionProviderKey: 'countries:uk.statePensionProvider',
  statePensionProviderGloss: 'dwp',
  livingStandardsMonthly: { modest: 1_500, middle: 2_500, comfortable: 3_400, ceiling: 4_600 },
  products: [
    {
      key: 'isa',
      nameKey: 'countries:uk.products.isa.name',
      nameGloss: 'isa',
      shortNameKey: 'countries:uk.products.isa.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxFree',
      defaultMonthly: 300,
      defaultReturnRate: 0.06,
      defaultFees: 0.003, // wrapper-level platform fee + low-cost index fund
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      noteKey: 'countries:uk.products.isa.note',
      info: {
        key: 'countries:uk.products.isa.info',
        link: 'https://www.gov.uk/individual-savings-accounts',
      },
      infoReturnRate: { key: 'countries:uk.products.isa.infoReturnRate' },
    },
    brokerageProduct({
      key: 'gia',
      accent: '#36a2b4', // --teal
      nameKey: 'countries:uk.products.gia.name',
      nameGloss: 'gia',
      shortNameKey: 'countries:uk.products.gia.shortName',
      defaultMonthly: 150,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.15,
      noteKey: 'countries:uk.products.gia.note',
      info: { key: 'countries:uk.products.gia.info', link: 'https://www.gov.uk/capital-gains-tax' },
      infoWithdrawTax: { key: 'countries:uk.products.gia.infoWithdrawTax' },
    }),
    {
      key: 'sipp',
      nameKey: 'countries:uk.products.sipp.name',
      nameGloss: 'sipp',
      shortNameKey: 'countries:uk.products.sipp.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 250,
      defaultReturnRate: 0.06,
      defaultFees: 0.005, // SIPP platform + typical fund TER
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:uk.products.sipp.note',
      info: {
        key: 'countries:uk.products.sipp.info',
        link: 'https://www.gov.uk/personal-pensions-your-rights',
      },
      infoWithdrawTax: { key: 'countries:uk.products.sipp.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:uk.products.sipp.infoContributionBenefits' },
    },
    {
      key: 'lisa',
      nameKey: 'countries:uk.products.lisa.name',
      nameGloss: 'lisa',
      shortNameKey: 'countries:uk.products.lisa.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.08,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:uk.products.lisa.note',
      info: { key: 'countries:uk.products.lisa.info', link: 'https://www.gov.uk/lifetime-isa' },
    },
    {
      key: 'workplace',
      nameKey: 'countries:uk.products.workplace.name',
      shortNameKey: 'countries:uk.products.workplace.shortName',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 150,
      defaultReturnRate: 0.05,
      defaultFees: 0.005, // default workplace default funds (Nest etc.)
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.17,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:uk.products.workplace.note',
      info: {
        key: 'countries:uk.products.workplace.info',
        link: 'https://www.gov.uk/workplace-pensions',
      },
      infoWithdrawTax: { key: 'countries:uk.products.workplace.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:uk.products.workplace.infoContributionBenefits' },
    },
    {
      key: 'savings',
      nameKey: 'countries:uk.products.savings.name',
      shortNameKey: 'countries:uk.products.savings.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.04,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      noteKey: 'countries:uk.products.savings.note',
      info: { key: 'countries:uk.products.savings.info' },
      infoWithdrawTax: { key: 'countries:uk.products.savings.infoWithdrawTax' },
    },
    {
      key: 'premium',
      nameKey: 'countries:uk.products.premium.name',
      shortNameKey: 'countries:uk.products.premium.shortName',
      accent: '#6b7280',
      taxCategory: 'taxFree',
      defaultMonthly: 50,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.03,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      noteKey: 'countries:uk.products.premium.note',
      info: {
        key: 'countries:uk.products.premium.info',
        link: 'https://www.nsandi.com/products/premium-bonds',
      },
    },
    {
      key: 'gilts',
      nameKey: 'countries:uk.products.gilts.name',
      shortNameKey: 'countries:uk.products.gilts.shortName',
      accent: '#665430', // --umber
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.035,
      defaultFees: 0,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.03,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:uk.products.gilts.note',
      info: {
        key: 'countries:uk.products.gilts.info',
        link: 'https://www.dmo.gov.uk/responsibilities/gilt-market/about-gilts/',
      },
      infoReturnRate: { key: 'countries:uk.products.gilts.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:uk.products.gilts.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateUk),
    employerMatches: [
      {
        productKey: 'workplace',
        defaultMatchRate: 0.03,
        maxMonthly: 400,
        enabledByDefault: true,
      },
    ],
    stateSubsidies: [
      {
        productKey: 'lisa',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 4_000,
          rate: 0.25,
          maxAnnualSubsidy: 1_000,
        },
      },
      {
        productKey: 'sipp',
        kind: {
          type: 'pensionRelief',
          maxAnnualContribution: 60_000,
        },
      },
    ],
  },
}
