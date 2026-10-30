import { withoutState } from '../tax'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile } from './types'

// Simplified Croatian payroll → net. Croatia adopted the euro on 2023-01-01.
// 2024 reform: progressive surtax (prirez) replaced by municipal income-tax
// rate, which varies; this uses the city of Zagreb 2025 schedule.
//   - Pension contributions (mirovinski doprinos): 20% of gross, paid by
//     employee. Of that, 15% to pillar I (state), 5% to pillar II (mandatory
//     funded). Health insurance 16.5% is paid by the employer on top — not from
//     gross — and is NOT modelled here.
//   - Personal allowance (osobni odbitak): €600/mo (raised from €560 in 2025)
//   - Income tax (Zagreb rates 2025): 23% up to €5 000/mo taxable, 35% above.
const HR_PENSION_RATE = 0.2
const HR_PERSONAL_ALLOWANCE = 600
const HR_LOWER_RATE = 0.23
const HR_UPPER_RATE = 0.35
const HR_BRACKET_CEILING = 5_000

function netSalaryHr(gross: number): number {
  if (gross <= 0) return 0
  const pension = gross * HR_PENSION_RATE
  const baseAfterPension = Math.max(0, gross - pension)
  const taxable = Math.max(0, baseAfterPension - HR_PERSONAL_ALLOWANCE)
  let tax: number
  if (taxable <= HR_BRACKET_CEILING) {
    tax = taxable * HR_LOWER_RATE
  } else {
    tax = HR_BRACKET_CEILING * HR_LOWER_RATE + (taxable - HR_BRACKET_CEILING) * HR_UPPER_RATE
  }
  return Math.max(0, gross - pension - tax)
}

// Stylised paušalni obrt — flat-rate self-employed regime up to €40 000/yr
// revenue. Tax is a flat % of revenue using statutory income brackets, plus a
// roughly fixed monthly social-security contribution.
const HR_PAUSAL_SS_MONTHLY = 200 // stylised minimum mandatory pension+health
const HR_PAUSAL_TAX_RATE = 0.08 // ~8.05% headline rate on assumed annual profit

function netSalaryHrPausal(gross: number): number {
  if (gross <= 0) return 0
  const tax = gross * HR_PAUSAL_TAX_RATE
  return Math.max(0, gross - HR_PAUSAL_SS_MONTHLY - tax)
}

/** Marginal HR personal income-tax rate on the next € of deductible income.
 * The personal allowance and 20% pension contribution are subtracted from gross
 * first; the resulting taxable income falls in the 23% or 35% band. */
export function pitMarginalRateHr(grossMonthly: number): number {
  if (grossMonthly <= 0) return 0
  const taxable = Math.max(0, grossMonthly * (1 - HR_PENSION_RATE) - HR_PERSONAL_ALLOWANCE)
  if (taxable <= 0) return 0
  return taxable <= HR_BRACKET_CEILING ? HR_LOWER_RATE : HR_UPPER_RATE
}

export const hr: CountryProfile = {
  id: 'hr',
  nameKey: 'countries:hr.name',
  flag: '🇭🇷',
  currency: EUR('hr-HR'),
  demographics: { currentAge: 25, retireAge: 65, lifeExpectancy: 78 },
  // Macro defaults: DZS average gross earnings 2024; HICP 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 1_820,
    necessaryExpensesMonthly: 750,
    statePensionMonthly: 550,
  },
  inflationAnnual: 0.025,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryHr,
  payrollBreakdownNoteKey: 'countries:hr.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:hr.contractor.checkboxLabel',
    modes: [
      {
        key: 'pausal',
        labelKey: 'countries:hr.contractor.modes.pausal.label',
        netSalary: netSalaryHrPausal,
        breakdownNote: { key: 'countries:hr.contractor.modes.pausal.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:hr.statePensionLabel',
  statePensionProviderKey: 'countries:hr.statePensionProvider',
  statePensionProviderGloss: 'hzmo',
  livingStandardsMonthly: { modest: 750, middle: 1_250, comfortable: 1_700, ceiling: 2_300 },
  products: [
    {
      key: 'pillar3',
      nameKey: 'countries:hr.products.pillar3.name',
      nameGloss: 'hrPillar3',
      shortNameKey: 'countries:hr.products.pillar3.shortName',
      accent: '#c8553d',
      taxCategory: 'taxFree',
      defaultMonthly: 80,
      defaultReturnRate: 0.05,
      defaultFees: 0.008,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.5, bonds: 0.4, cash: 0.1 },
      noteKey: 'countries:hr.products.pillar3.note',
      info: {
        key: 'countries:hr.products.pillar3.info',
        link: 'https://www.hanfa.hr/potrosaci/financijske-usluge/mirovinski-sustav/dobrovoljno-mirovinsko-osiguranje/',
      },
      infoReturnRate: { key: 'countries:hr.products.pillar3.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:hr.products.pillar3.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:hr.products.pillar3.infoContributionBenefits' },
    },
    {
      key: 'fond',
      nameKey: 'countries:hr.products.fond.name',
      shortNameKey: 'countries:hr.products.fond.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.06,
      defaultFees: 0.015,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:hr.products.fond.note',
      info: { key: 'countries:hr.products.fond.info' },
      infoWithdrawTax: { key: 'countries:hr.products.fond.infoWithdrawTax' },
    },
    brokerageProduct({
      key: 'brokerage',
      nameKey: 'countries:hr.products.brokerage.name',
      defaultMonthly: 150,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.25,
      noteKey: 'countries:hr.products.brokerage.note',
      info: { key: 'countries:hr.products.brokerage.info' },
      infoWithdrawTax: { key: 'countries:hr.products.brokerage.infoWithdrawTax' },
    }),
    {
      key: 'lifeinsurance',
      nameKey: 'countries:hr.products.lifeinsurance.name',
      shortNameKey: 'countries:hr.products.lifeinsurance.shortName',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 50,
      defaultReturnRate: 0.025,
      defaultFees: 0.02,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      noteKey: 'countries:hr.products.lifeinsurance.note',
      info: { key: 'countries:hr.products.lifeinsurance.info' },
      infoReturnRate: { key: 'countries:hr.products.lifeinsurance.infoReturnRate' },
    },
    bankDepositsProduct({
      key: 'deposits',
      defaultMonthly: 60,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.1,
      noteKey: 'countries:hr.products.deposits.note',
      info: { key: 'countries:hr.products.deposits.info' },
      infoWithdrawTax: { key: 'countries:hr.products.deposits.infoWithdrawTax' },
    }),
    {
      key: 'bonds',
      nameKey: 'countries:hr.products.bonds.name',
      shortNameKey: 'countries:hr.products.bonds.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 60,
      defaultReturnRate: 0.035,
      defaultFees: 0,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:hr.products.bonds.note',
      info: {
        key: 'countries:hr.products.bonds.info',
        link: 'https://mfin.gov.hr/istaknute-teme/javni-dug/ponuda-obveznica-republike-hrvatske/3705',
      },
      infoReturnRate: { key: 'countries:hr.products.bonds.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:hr.products.bonds.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateHr),
    stateSubsidies: [
      {
        productKey: 'pillar3',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 663.62,
          rate: 0.15,
          maxAnnualSubsidy: 99.54,
        },
      },
    ],
  },
}
