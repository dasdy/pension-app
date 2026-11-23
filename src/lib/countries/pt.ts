import { bracketRate, bracketTax, withoutState } from '../tax'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile } from './types'

// Portuguese payroll → net. 2025 statutory rates (OE 2025 reform):
//   - Employee social security (Segurança Social): 11% of gross
//   - IRS progressive 9-bracket schedule (annual taxable, /12 for monthly):
//       13.0% to €8 059, 16.5% to €12 160, 22.0% to €17 233, 25.0% to €22 306,
//       32.0% to €28 400, 35.5% to €41 629, 43.5% to €44 987, 45.0% to €83 696,
//       48.0% above. Rates in brackets 1–6 cut vs 2024 (OE2025 art. 99-A).
//   - Personal deduction modelled as a flat €100/mo for the median earner.
//     (Statutory mínimo de existência is more complex.)
const PT_SS_RATE = 0.11
const PT_PERSONAL_CREDIT_MONTHLY = 100
const PT_BRACKETS: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 8_059 / 12, rate: 0.13 },
  { ceiling: 12_160 / 12, rate: 0.165 },
  { ceiling: 17_233 / 12, rate: 0.22 },
  { ceiling: 22_306 / 12, rate: 0.25 },
  { ceiling: 28_400 / 12, rate: 0.32 },
  { ceiling: 41_629 / 12, rate: 0.355 },
  { ceiling: 44_987 / 12, rate: 0.435 },
  { ceiling: 83_696 / 12, rate: 0.45 },
  { ceiling: Infinity, rate: 0.48 },
]
// IRS-Jovem 2025: exempts a fraction of labour income (cap 55× IAS).
// IAS 2025 = €522.50, so the annual ceiling is €28 737.50 (≈ €2 394.79/mo).
const PT_JOVEM_CAP_MONTHLY = (55 * 522.5) / 12

function irsMonthly(taxable: number): number {
  return bracketTax(taxable, PT_BRACKETS)
}

function netSalaryPt(gross: number): number {
  if (gross <= 0) return 0
  const ss = gross * PT_SS_RATE
  const taxable = Math.max(0, gross - ss)
  const tax = Math.max(0, irsMonthly(taxable) - PT_PERSONAL_CREDIT_MONTHLY)
  return Math.max(0, gross - ss - tax)
}

// Stylised "regime simplificado" for self-employed (categoria B, < €200k/yr
// revenue): 75% of revenue is taxable income (for typical services); SS at
// 21.4% paid on 70% of revenue. Revenue interpreted as monthly invoice.
const PT_SIMPL_TAXABLE_RATIO = 0.75
const PT_SIMPL_SS_RATE = 0.214
const PT_SIMPL_SS_BASE = 0.7

function netSalaryPtSimplificado(gross: number): number {
  if (gross <= 0) return 0
  const ss = gross * PT_SIMPL_SS_BASE * PT_SIMPL_SS_RATE
  const taxable = gross * PT_SIMPL_TAXABLE_RATIO
  const tax = Math.max(0, irsMonthly(taxable) - PT_PERSONAL_CREDIT_MONTHLY)
  return Math.max(0, gross - ss - tax)
}

/** Marginal IRS rate on the next € of taxable income, evaluated at the user's
 * post-SS monthly taxable. The PT bracket schedule already lives in
 * `PT_BRACKETS`; this just finds which one contains the taxable amount. Not
 * used to model PPR (a tax credit, not a deduction), but the contribution-
 * benefits engine requires the field for tax-refund computations. */
export function pitMarginalRatePt(grossMonthly: number): number {
  if (grossMonthly <= 0) return 0
  const taxable = Math.max(0, grossMonthly - grossMonthly * PT_SS_RATE)
  return bracketRate(taxable, PT_BRACKETS)
}

// IRS-Jovem (2025): under-35s in their first 10 years of work get a tiered IRS
// reduction on labour income (categoria A or B), capped at 55× IAS/yr. We model
// it by exempting `min(labour, cap) × reliefFraction` from the IRS taxable base.
// This is an approximation — strict rule is "isento com englobamento" (still
// counts for marginal rate determination). Effective net is within ~1–2pp.
function netSalaryPtJovem(gross: number, reliefFraction: number): number {
  if (gross <= 0) return 0
  const ss = gross * PT_SS_RATE
  const taxableBase = Math.max(0, gross - ss)
  const exempt = Math.min(taxableBase, PT_JOVEM_CAP_MONTHLY) * reliefFraction
  const taxAfterRelief = Math.max(0, taxableBase - exempt)
  const tax = Math.max(0, irsMonthly(taxAfterRelief) - PT_PERSONAL_CREDIT_MONTHLY)
  return Math.max(0, gross - ss - tax)
}

export const pt: CountryProfile = {
  id: 'pt',
  nameKey: 'countries:pt.name',
  flag: '🇵🇹',
  currency: EUR('pt-PT'),
  demographics: { currentAge: 25, retireAge: 66, lifeExpectancy: 81 },
  // Macro defaults: INE average gross remuneration 2024; CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 1_600,
    necessaryExpensesMonthly: 900,
    statePensionMonthly: 600,
  },
  inflationAnnual: 0.026,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryPt,
  payrollBreakdownNoteKey: 'countries:pt.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:pt.contractor.checkboxLabel',
    modes: [
      {
        key: 'simplificado',
        labelKey: 'countries:pt.contractor.modes.simplificado.label',
        netSalary: netSalaryPtSimplificado,
        breakdownNote: { key: 'countries:pt.contractor.modes.simplificado.breakdownNote' },
      },
      {
        key: 'jovem-y1',
        labelKey: 'countries:pt.contractor.modes.jovem-y1.label',
        netSalary: (g) => netSalaryPtJovem(g, 1.0),
        breakdownNote: { key: 'countries:pt.contractor.modes.jovem-y1.breakdownNote' },
      },
      {
        key: 'jovem-y2-4',
        labelKey: 'countries:pt.contractor.modes.jovem-y2-4.label',
        netSalary: (g) => netSalaryPtJovem(g, 0.75),
        breakdownNote: { key: 'countries:pt.contractor.modes.jovem-y2-4.breakdownNote' },
      },
      {
        key: 'jovem-y5-7',
        labelKey: 'countries:pt.contractor.modes.jovem-y5-7.label',
        netSalary: (g) => netSalaryPtJovem(g, 0.5),
        breakdownNote: { key: 'countries:pt.contractor.modes.jovem-y5-7.breakdownNote' },
      },
      {
        key: 'jovem-y8-10',
        labelKey: 'countries:pt.contractor.modes.jovem-y8-10.label',
        netSalary: (g) => netSalaryPtJovem(g, 0.25),
        breakdownNote: { key: 'countries:pt.contractor.modes.jovem-y8-10.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:pt.statePensionLabel',
  statePensionProviderKey: 'countries:pt.statePensionProvider',
  statePensionProviderGloss: 'segurancaSocial',
  livingStandardsMonthly: { modest: 900, middle: 1_300, comfortable: 1_750, ceiling: 2_400 },
  products: [
    {
      key: 'ppr',
      nameKey: 'countries:pt.products.ppr.name',
      nameGloss: 'ppr',
      shortNameKey: 'countries:pt.products.ppr.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultFees: 0.01,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:pt.products.ppr.note',
      info: { key: 'countries:pt.products.ppr.info', link: 'https://www.cmvm.pt/' },
      infoReturnRate: { key: 'countries:pt.products.ppr.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:pt.products.ppr.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:pt.products.ppr.infoContributionBenefits' },
    },
    {
      key: 'pprseguros',
      nameKey: 'countries:pt.products.pprseguros.name',
      shortNameKey: 'countries:pt.products.pprseguros.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 60,
      defaultReturnRate: 0.03,
      defaultFees: 0.018,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.07,
      factorMix: { equity: 0.2, bonds: 0.65, cash: 0.15 },
      noteKey: 'countries:pt.products.pprseguros.note',
      info: { key: 'countries:pt.products.pprseguros.info' },
      infoReturnRate: { key: 'countries:pt.products.pprseguros.infoReturnRate' },
      infoContributionBenefits: {
        key: 'countries:pt.products.pprseguros.infoContributionBenefits',
      },
    },
    {
      key: 'fundopensao',
      nameKey: 'countries:pt.products.fundopensao.name',
      shortNameKey: 'countries:pt.products.fundopensao.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxDeferred',
      defaultMonthly: 150,
      defaultReturnRate: 0.05,
      defaultFees: 0.008,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.55, bonds: 0.35, cash: 0.1 },
      noteKey: 'countries:pt.products.fundopensao.note',
      info: { key: 'countries:pt.products.fundopensao.info', link: 'https://www.cmvm.pt/' },
      infoWithdrawTax: { key: 'countries:pt.products.fundopensao.infoWithdrawTax' },
      infoContributionBenefits: {
        key: 'countries:pt.products.fundopensao.infoContributionBenefits',
      },
    },
    brokerageProduct({
      key: 'brokerage',
      accent: '#36a2b4', // --teal
      nameKey: 'countries:pt.products.brokerage.name',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.33,
      noteKey: 'countries:pt.products.brokerage.note',
      infoWithdrawTax: { key: 'countries:pt.products.brokerage.infoWithdrawTax' },
    }),
    {
      key: 'certificados',
      nameKey: 'countries:pt.products.certificados.name',
      shortNameKey: 'countries:pt.products.certificados.shortName',
      accent: '#d9a441',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.025,
      defaultFees: 0,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.2, cash: 0.8 },
      noteKey: 'countries:pt.products.certificados.note',
      info: { key: 'countries:pt.products.certificados.info', link: 'https://www.igcp.pt/' },
      infoReturnRate: { key: 'countries:pt.products.certificados.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:pt.products.certificados.infoWithdrawTax' },
    },
    bankDepositsProduct({
      key: 'deposits',
      defaultMonthly: 80,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.1,
      noteKey: 'countries:pt.products.deposits.note',
      infoWithdrawTax: { key: 'countries:pt.products.deposits.infoWithdrawTax' },
    }),
    {
      key: 'lifeinsurance',
      nameKey: 'countries:pt.products.lifeinsurance.name',
      shortNameKey: 'countries:pt.products.lifeinsurance.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 40,
      defaultReturnRate: 0.025,
      defaultFees: 0.02,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      noteKey: 'countries:pt.products.lifeinsurance.note',
      info: { key: 'countries:pt.products.lifeinsurance.info' },
      infoReturnRate: { key: 'countries:pt.products.lifeinsurance.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:pt.products.lifeinsurance.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRatePt),
    employerMatches: [
      {
        productKey: 'fundopensao',
        defaultMatchRate: 0.05,
        maxMonthly: 250,
        enabledByDefault: false,
      },
    ],
    stateSubsidies: [
      {
        productKey: ['ppr', 'pprseguros', 'fundopensao'],
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 2_000,
          rate: 0.2,
          maxAnnualSubsidy: 400,
        },
      },
    ],
  },
}
