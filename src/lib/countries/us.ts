import { bracketRate, bracketTax, withoutState, type TaxBracket } from '../tax'
import type { CountryProfile } from './types'

// Simplified US payroll → net (single filer, California resident). 2024 stylised:
//   - FICA: Social Security 6.2% on first $168 600/yr (≈ $14 050/mo);
//     Medicare 1.45% on all earnings (Additional Medicare 0.9% above
//     $200 000/yr is not modelled).
//   - Federal income tax (single, 2024 brackets, monthly ceilings):
//       10% to $11 600/yr, 12% to $47 150, 22% to $100 525,
//       24% to $191 950, 32% to $243 725, 35% to $609 350, 37% above.
//   - Standard deduction (single): $14 600/yr ≈ $1 217/mo.
//   - California state tax (single, 2024 stylised): 1% to $10 412,
//     2% to $24 684, 4% to $38 959, 6% to $54 081, 8% to $68 350,
//     9.3% to $349 137, 10.3% to $418 961, 11.3% to $698 271, 12.3% above.
//     Mental Health Services tax (+1% above $1M) not modelled.
//   - California standard deduction (single): $5 363/yr ≈ $447/mo.
// Numbers tuned for UI defaults — not statutory-complete.
const US_SS_RATE = 0.062
const US_SS_CAP_MONTHLY = 168_600 / 12
const US_MEDICARE_RATE = 0.0145
const US_FED_DEDUCTION_MONTHLY = 14_600 / 12
const US_FED_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 11_600 / 12, rate: 0.1 },
  { ceiling: 47_150 / 12, rate: 0.12 },
  { ceiling: 100_525 / 12, rate: 0.22 },
  { ceiling: 191_950 / 12, rate: 0.24 },
  { ceiling: 243_725 / 12, rate: 0.32 },
  { ceiling: 609_350 / 12, rate: 0.35 },
  { ceiling: Infinity, rate: 0.37 },
]
const CA_STATE_DEDUCTION_MONTHLY = 5_363 / 12
const CA_STATE_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 10_412 / 12, rate: 0.01 },
  { ceiling: 24_684 / 12, rate: 0.02 },
  { ceiling: 38_959 / 12, rate: 0.04 },
  { ceiling: 54_081 / 12, rate: 0.06 },
  { ceiling: 68_350 / 12, rate: 0.08 },
  { ceiling: 349_137 / 12, rate: 0.093 },
  { ceiling: 418_961 / 12, rate: 0.103 },
  { ceiling: 698_271 / 12, rate: 0.113 },
  { ceiling: Infinity, rate: 0.123 },
]

// Annual ordinary-income schedule for tax-deferred (401k / Traditional IRA)
// withdrawals: the federal standard deduction modelled as a 0%-rate first band,
// then the 2024 single-filer federal brackets shifted up by that deduction so
// the schedule reads on *gross* annual income. State income tax is excluded from
// the retirement schedule (states vary widely on pension treatment) — documented
// in AssumptionsView. Thresholds are inflation-indexed by the engine.
const US_FED_STD_DEDUCTION_ANNUAL = 14_600
export const US_RETIREMENT_TAX_BRACKETS: readonly TaxBracket[] = [
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL, rate: 0 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 11_600, rate: 0.1 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 47_150, rate: 0.12 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 100_525, rate: 0.22 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 191_950, rate: 0.24 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 243_725, rate: 0.32 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 609_350, rate: 0.35 },
  { ceiling: Infinity, rate: 0.37 },
]

function netSalaryUs(gross: number): number {
  if (gross <= 0) return 0
  const ssWage = Math.min(gross, US_SS_CAP_MONTHLY)
  const fica = ssWage * US_SS_RATE + gross * US_MEDICARE_RATE
  const fedTaxable = Math.max(0, gross - US_FED_DEDUCTION_MONTHLY)
  const fedTax = bracketTax(fedTaxable, US_FED_BRACKETS)
  const caTaxable = Math.max(0, gross - CA_STATE_DEDUCTION_MONTHLY)
  const caTax = bracketTax(caTaxable, CA_STATE_BRACKETS)
  return Math.max(0, gross - fica - fedTax - caTax)
}

// Stylised Schedule C / 1099 sole proprietor. The salary input is treated as
// monthly net earnings from self-employment (revenue minus business expenses).
// Self-employment tax: 12.4% Social Security on 92.35% of net earnings up to
// the SS wage base + 2.9% Medicare uncapped (no Additional Medicare). Half of
// SE tax is deductible from federal taxable income (above-the-line). Federal
// and California brackets then apply normally, with the federal standard
// deduction; California taxes the full net earnings (no SE-tax deduction).
const SE_SS_RATE = 0.124
const SE_MEDICARE_RATE = 0.029
const SE_BASE_FRACTION = 0.9235

function selfEmploymentTax(grossMonthly: number): {
  total: number
  deductibleHalf: number
} {
  const seBase = Math.max(0, grossMonthly) * SE_BASE_FRACTION
  const ssBase = Math.min(seBase, US_SS_CAP_MONTHLY)
  const ss = ssBase * SE_SS_RATE
  const medicare = seBase * SE_MEDICARE_RATE
  const total = ss + medicare
  return { total, deductibleHalf: total / 2 }
}

function netSelfEmployedUs(gross: number): number {
  if (gross <= 0) return 0
  const { total: seTax, deductibleHalf } = selfEmploymentTax(gross)
  const fedTaxable = Math.max(0, gross - deductibleHalf - US_FED_DEDUCTION_MONTHLY)
  const fedTax = bracketTax(fedTaxable, US_FED_BRACKETS)
  const caTaxable = Math.max(0, gross - CA_STATE_DEDUCTION_MONTHLY)
  const caTax = bracketTax(caTaxable, CA_STATE_BRACKETS)
  return Math.max(0, gross - seTax - fedTax - caTax)
}

/**
 * Marginal federal income-tax rate on the next $ of deductible pension
 * contribution (used for 401(k) / Traditional IRA refund estimates). State tax
 * is excluded — Roth deductions don't get state relief, and traditional
 * deductions ride above-the-line federally only in this simplified model.
 */
export function pitMarginalRateUs(grossMonthly: number): number {
  if (grossMonthly <= US_FED_DEDUCTION_MONTHLY) return 0
  const fedTaxable = grossMonthly - US_FED_DEDUCTION_MONTHLY
  return bracketRate(fedTaxable, US_FED_BRACKETS)
}

export const us: CountryProfile = {
  id: 'us',
  nameKey: 'countries:us.name',
  flag: '🇺🇸',
  currency: {
    code: 'USD',
    symbol: '$',
    symbolPosition: 'prefix',
    locale: 'en-US',
  },
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 79 },
  // Macro defaults: BLS median weekly earnings 2024 (national); CPI 2024; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 5_020,
    necessaryExpensesMonthly: 2_800,
    statePensionMonthly: 1_900,
  },
  inflationAnnual: 0.029,
  inflationVolatility: { sigma: 0.015, persistence: 0.55 },
  retirementReturnAnnual: 0.03,
  retirementTaxBrackets: US_RETIREMENT_TAX_BRACKETS,
  netSalary: netSalaryUs,
  payrollBreakdownNoteKey: 'countries:us.payrollBreakdownNote',
  subnationalNoteKey: 'countries:us.subnationalNote',
  contractor: {
    checkboxLabelKey: 'countries:us.contractor.checkboxLabel',
    modes: [
      {
        key: 'schedule-c',
        labelKey: 'countries:us.contractor.modes.schedule-c.label',
        netSalary: netSelfEmployedUs,
        breakdownNote: { key: 'countries:us.contractor.modes.schedule-c.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:us.statePensionLabel',
  statePensionLabelGloss: 'socialSecurity',
  statePensionProviderKey: 'countries:us.statePensionProvider',
  statePensionProviderGloss: 'socialSecurity',
  livingStandardsMonthly: { modest: 2_800, middle: 3_900, comfortable: 5_300, ceiling: 7_200 },
  products: [
    {
      key: 'k401',
      nameKey: 'countries:us.products.k401.name',
      nameGloss: 'k401',
      shortNameKey: 'countries:us.products.k401.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 500,
      defaultReturnRate: 0.06,
      defaultFees: 0.005, // typical 401(k) plan admin + fund TER
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:us.products.k401.note',
      info: {
        key: 'countries:us.products.k401.info',
        link: 'https://www.irs.gov/retirement-plans/401k-plans',
      },
      infoWithdrawTax: { key: 'countries:us.products.k401.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:us.products.k401.infoContributionBenefits' },
    },
    {
      key: 'traditionalira',
      nameKey: 'countries:us.products.traditionalira.name',
      nameGloss: 'tradIra',
      shortNameKey: 'countries:us.products.traditionalira.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:us.products.traditionalira.note',
      info: {
        key: 'countries:us.products.traditionalira.info',
        link: 'https://www.irs.gov/retirement-plans/traditional-iras',
      },
      infoWithdrawTax: { key: 'countries:us.products.traditionalira.infoWithdrawTax' },
      infoContributionBenefits: {
        key: 'countries:us.products.traditionalira.infoContributionBenefits',
      },
    },
    {
      key: 'rothira',
      nameKey: 'countries:us.products.rothira.name',
      nameGloss: 'rothIra',
      shortNameKey: 'countries:us.products.rothira.shortName',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 200,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:us.products.rothira.note',
      info: {
        key: 'countries:us.products.rothira.info',
        link: 'https://www.irs.gov/retirement-plans/roth-iras',
      },
      infoWithdrawTax: { key: 'countries:us.products.rothira.infoWithdrawTax' },
    },
    {
      key: 'brokerage',
      nameKey: 'countries:us.products.brokerage.name',
      shortNameKey: 'countries:us.products.brokerage.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 300,
      defaultReturnRate: 0.07,
      defaultFees: 0.0015, // direct ETFs (VTI/VOO ≈ 0.03–0.20%); broker is free
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      noteKey: 'countries:us.products.brokerage.note',
      info: { key: 'countries:us.products.brokerage.info' },
      infoReturnRate: { key: 'countries:us.products.brokerage.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:us.products.brokerage.infoWithdrawTax' },
    },
    {
      key: 'hysa',
      nameKey: 'countries:us.products.hysa.name',
      nameGloss: 'hysa',
      shortNameKey: 'countries:us.products.hysa.shortName',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 150,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      noteKey: 'countries:us.products.hysa.note',
      info: { key: 'countries:us.products.hysa.info' },
      infoReturnRate: { key: 'countries:us.products.hysa.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:us.products.hysa.infoWithdrawTax' },
    },
    {
      key: 'treasuries',
      nameKey: 'countries:us.products.treasuries.name',
      shortNameKey: 'countries:us.products.treasuries.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:us.products.treasuries.note',
      info: {
        key: 'countries:us.products.treasuries.info',
        link: 'https://www.treasurydirect.gov/',
      },
      infoReturnRate: { key: 'countries:us.products.treasuries.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:us.products.treasuries.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateUs),
    taxDeductionPools: [
      {
        id: 'us-401k',
        annualCap: 23_000,
        eligibleKeys: ['k401'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
      {
        id: 'us-ira',
        annualCap: 7_000,
        eligibleKeys: ['traditionalira'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'k401',
        defaultMatchRate: 0.05,
        maxMonthly: 1_500,
        enabledByDefault: true,
      },
    ],
  },
}
