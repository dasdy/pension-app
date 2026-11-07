import { withoutState } from '../tax'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile, TaxDeductionPoolCapCtx } from './types'

// Dutch payroll → net. Income tax + national insurance premiums are bundled in
// the "loonbelasting" up to the bracket-2 threshold; above that it's pure
// income tax. 2025 statutory rates and credit phase-outs:
//   - Bracket 1: 35.82% on first €38 441/yr (≈ €3 203/mo)
//   - Bracket 2: 37.48% up to €76 817/yr (≈ €6 401/mo)
//   - Bracket 3: 49.50% above
// Credits modelled as 2025 piecewise functions (vs the old flat €740/mo):
//   - Algemene heffingskorting: max €3 362/yr, tapers at 6.337% above €28 406
//   - Arbeidskorting: 4-segment ramp peaking at ~€5 599/yr around €43k,
//     tapering at 6.51% to zero by ~€129k. Not available to ZZP.
const NL_BRACKET_1 = 3_203
const NL_BRACKET_2 = 6_401
const NL_RATE_1 = 0.3582
const NL_RATE_2 = 0.3748
const NL_RATE_3 = 0.495

// Algemene heffingskorting 2025 (annual, recomputed monthly).
const NL_AHK_MAX_YEARLY = 3_362
const NL_AHK_TAPER_START_YEARLY = 28_406
const NL_AHK_TAPER_RATE = 0.06337

function algemeneHeffingskortingMonthly(grossMonthly: number): number {
  const yearly = Math.max(0, grossMonthly) * 12
  if (yearly <= NL_AHK_TAPER_START_YEARLY) return NL_AHK_MAX_YEARLY / 12
  const taper = (yearly - NL_AHK_TAPER_START_YEARLY) * NL_AHK_TAPER_RATE
  return Math.max(0, NL_AHK_MAX_YEARLY - taper) / 12
}

// Arbeidskorting 2025 (annual labour income → annual credit, then /12).
const NL_AK_KNOT_1 = 12_169 // 8.053% ramp up to here
const NL_AK_KNOT_2 = 26_288 // +30.030% ramp
const NL_AK_KNOT_3 = 43_071 // +2.258% ramp to peak
const NL_AK_TAPER_END = 129_078 // taper to zero
const NL_AK_RAMP_1 = 0.08053
const NL_AK_RAMP_2 = 0.3003
const NL_AK_RAMP_3 = 0.02258
const NL_AK_TAPER = 0.0651
const NL_AK_VALUE_1 = NL_AK_KNOT_1 * NL_AK_RAMP_1
const NL_AK_VALUE_2 = NL_AK_VALUE_1 + (NL_AK_KNOT_2 - NL_AK_KNOT_1) * NL_AK_RAMP_2
const NL_AK_PEAK = NL_AK_VALUE_2 + (NL_AK_KNOT_3 - NL_AK_KNOT_2) * NL_AK_RAMP_3

function arbeidskortingMonthly(labourMonthly: number): number {
  const yearly = Math.max(0, labourMonthly) * 12
  let credit: number
  if (yearly <= NL_AK_KNOT_1) credit = yearly * NL_AK_RAMP_1
  else if (yearly <= NL_AK_KNOT_2) credit = NL_AK_VALUE_1 + (yearly - NL_AK_KNOT_1) * NL_AK_RAMP_2
  else if (yearly <= NL_AK_KNOT_3) credit = NL_AK_VALUE_2 + (yearly - NL_AK_KNOT_2) * NL_AK_RAMP_3
  else if (yearly <= NL_AK_TAPER_END) credit = NL_AK_PEAK - (yearly - NL_AK_KNOT_3) * NL_AK_TAPER
  else credit = 0
  return Math.max(0, credit) / 12
}

function box1TaxMonthly(taxable: number): number {
  if (taxable <= NL_BRACKET_1) return taxable * NL_RATE_1
  if (taxable <= NL_BRACKET_2) {
    return NL_BRACKET_1 * NL_RATE_1 + (taxable - NL_BRACKET_1) * NL_RATE_2
  }
  return (
    NL_BRACKET_1 * NL_RATE_1 +
    (NL_BRACKET_2 - NL_BRACKET_1) * NL_RATE_2 +
    (taxable - NL_BRACKET_2) * NL_RATE_3
  )
}

function netSalaryNl(gross: number): number {
  if (gross <= 0) return 0
  const credits = algemeneHeffingskortingMonthly(gross) + arbeidskortingMonthly(gross)
  const tax = Math.max(0, box1TaxMonthly(gross) - credits)
  return Math.max(0, gross - tax)
}

// Stylised ZZP (self-employed) regime. Revenue is taken as monthly invoice.
// Approximations: zelfstandigenaftrek €2 470/yr deduction (≈ €206/mo);
// MKB-winstvrijstelling 12.7% of profit; Zvw 5.32% on profit up to ~€71k/yr.
// Then income-tax brackets above. Heffingskorting available; arbeidskorting
// not (it requires labour income, not winst uit onderneming).
const NL_ZZP_DEDUCTION_MONTHLY = 206
const NL_ZZP_MKB_VRIJSTELLING = 0.127
const NL_ZVW_RATE = 0.0532
const NL_ZVW_BASE_CAP_MONTHLY = 71_628 / 12

function netSalaryNlZzp(gross: number): number {
  if (gross <= 0) return 0
  const profit = Math.max(0, gross - NL_ZZP_DEDUCTION_MONTHLY)
  const zvw = Math.min(profit, NL_ZVW_BASE_CAP_MONTHLY) * NL_ZVW_RATE
  const taxable = profit * (1 - NL_ZZP_MKB_VRIJSTELLING)
  const tax = Math.max(0, box1TaxMonthly(taxable) - algemeneHeffingskortingMonthly(taxable))
  return Math.max(0, gross - zvw - tax)
}

/** Marginal box-1 rate on the next € of deductible contribution. */
export function pitMarginalRateNl(grossMonthly: number): number {
  if (grossMonthly <= NL_BRACKET_1) return NL_RATE_1
  if (grossMonthly <= NL_BRACKET_2) return NL_RATE_2
  return NL_RATE_3
}

// Stylised lijfrente jaarruimte: ~13.3% of (gross − AOW franchise), capped at
// the statutory max. The real formula also subtracts a "factor A" for existing
// workplace-pension build-up; that term is omitted here.
const NL_LIJFRENTE_FRANCHISE_ANNUAL = 17_545
const NL_LIJFRENTE_RATE = 0.133
const NL_LIJFRENTE_MAX_ANNUAL = 17_500

export function jaarruimteAnnual(ctx: TaxDeductionPoolCapCtx): number {
  const grossAnnual = Math.max(0, ctx.grossMonthly) * 12
  const base = NL_LIJFRENTE_RATE * Math.max(0, grossAnnual - NL_LIJFRENTE_FRANCHISE_ANNUAL)
  return Math.min(NL_LIJFRENTE_MAX_ANNUAL, base)
}

export const nl: CountryProfile = {
  id: 'nl',
  nameKey: 'countries:nl.name',
  flag: '🇳🇱',
  currency: EUR('nl-NL'),
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 82 },
  // Macro defaults: CBS average gross wage 2024; HICP 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 4_450,
    necessaryExpensesMonthly: 1_700,
    statePensionMonthly: 1_500,
  },
  inflationAnnual: 0.025,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryNl,
  payrollBreakdownNoteKey: 'countries:nl.payrollBreakdownNote',
  taxModelNoteKey: 'countries:nl.taxModelNote',
  contractor: {
    checkboxLabelKey: 'countries:nl.contractor.checkboxLabel',
    modes: [
      {
        key: 'zzp',
        labelKey: 'countries:nl.contractor.modes.zzp.label',
        netSalary: netSalaryNlZzp,
        breakdownNote: { key: 'countries:nl.contractor.modes.zzp.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:nl.statePensionLabel',
  statePensionLabelGloss: 'aow',
  statePensionProviderKey: 'countries:nl.statePensionProvider',
  statePensionProviderGloss: 'svb',
  livingStandardsMonthly: { modest: 1_700, middle: 3_600, comfortable: 4_900, ceiling: 6_700 },
  products: [
    {
      key: 'workplace',
      nameKey: 'countries:nl.products.workplace.name',
      nameGloss: 'pensioenfonds',
      shortNameKey: 'countries:nl.products.workplace.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 300,
      defaultReturnRate: 0.05,
      defaultFees: 0.005,
      defaultTaxRate: 0.37,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:nl.products.workplace.note',
      info: { key: 'countries:nl.products.workplace.info' },
      infoWithdrawTax: { key: 'countries:nl.products.workplace.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:nl.products.workplace.infoContributionBenefits' },
    },
    {
      key: 'lijfrente',
      nameKey: 'countries:nl.products.lijfrente.name',
      nameGloss: 'lijfrente',
      shortNameKey: 'countries:nl.products.lijfrente.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.007,
      defaultTaxRate: 0.37,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.5, bonds: 0.4, cash: 0.1 },
      noteKey: 'countries:nl.products.lijfrente.note',
      info: {
        key: 'countries:nl.products.lijfrente.info',
        link: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/werk_en_inkomen/lijfrente/',
      },
      infoWithdrawTax: { key: 'countries:nl.products.lijfrente.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:nl.products.lijfrente.infoContributionBenefits' },
    },
    brokerageProduct({
      key: 'brokerage',
      defaultMonthly: 250,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.25,
      noteKey: 'countries:nl.products.brokerage.note',
      info: {
        key: 'countries:nl.products.brokerage.info',
        link: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3',
      },
      infoWithdrawTax: { key: 'countries:nl.products.brokerage.infoWithdrawTax' },
    }),
    {
      key: 'lifeinsurance',
      nameKey: 'countries:nl.products.lifeinsurance.name',
      shortNameKey: 'countries:nl.products.lifeinsurance.shortName',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 100,
      defaultReturnRate: 0.03,
      defaultFees: 0.02,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      noteKey: 'countries:nl.products.lifeinsurance.note',
      info: { key: 'countries:nl.products.lifeinsurance.info' },
      infoReturnRate: { key: 'countries:nl.products.lifeinsurance.infoReturnRate' },
    },
    bankDepositsProduct({
      key: 'savings',
      defaultMonthly: 120,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.1,
      noteKey: 'countries:nl.products.savings.note',
      info: { key: 'countries:nl.products.savings.info' },
      infoWithdrawTax: { key: 'countries:nl.products.savings.infoWithdrawTax' },
    }),
    {
      key: 'staatsobligaties',
      nameKey: 'countries:nl.products.staatsobligaties.name',
      shortNameKey: 'countries:nl.products.staatsobligaties.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:nl.products.staatsobligaties.note',
      info: {
        key: 'countries:nl.products.staatsobligaties.info',
        link: 'https://english.dsta.nl/',
      },
      infoReturnRate: { key: 'countries:nl.products.staatsobligaties.infoReturnRate' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateNl),
    taxDeductionPools: [
      {
        id: 'nl-lijfrente-jaarruimte',
        annualCap: jaarruimteAnnual,
        eligibleKeys: ['lijfrente'],
        allocation: 'proRata',
      },
    ],
    employerMatches: [
      {
        productKey: 'workplace',
        defaultMatchRate: 0.1,
        maxMonthly: 250,
        enabledByDefault: false,
      },
    ],
  },
}
