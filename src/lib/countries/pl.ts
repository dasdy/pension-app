import { msg, type MsgDescriptor } from '../msg'
import { withoutState } from '../tax'
import type { CountryProfile, CurrencyDef } from './types'

// Simplified Polish payroll → net. 2024 stylised:
//   - ZUS employee contributions: pension (emerytalna) 9.76% + disability
//     (rentowa) 1.5% + sickness (chorobowa) 2.45% = 13.71% of gross.
//     Annual ZUS cap (260 190 PLN/yr for pension+disability) not modelled.
//   - Health insurance (NFZ): 9% of (gross − ZUS), not deductible from PIT
//     since 2022 ("Polski Ład").
//   - PIT: 12% to 120 000 PLN/yr taxable (≈ 10 000 PLN/mo); 32% above.
//   - Tax-free allowance (kwota wolna): 30 000 PLN/yr — applied as a flat
//     credit of 3 600 PLN/yr (= 30 000 × 12%) ≈ 300 PLN/mo.
//   - Employee tax-deductible cost (koszty uzyskania) 250 PLN/mo (basic).
// Numbers tuned for UI defaults — not statutory-complete.
const PL_ZUS_RATE = 0.1371
const PL_HEALTH_RATE = 0.09
const PL_EMPLOYEE_COSTS_MONTHLY = 250
const PL_TAX_CREDIT_MONTHLY = 3_600 / 12
const PL_LOWER_RATE = 0.12
const PL_UPPER_RATE = 0.32
const PL_BRACKET_CEILING_MONTHLY = 120_000 / 12

function netSalaryPl(gross: number): number {
  if (gross <= 0) return 0
  const zus = gross * PL_ZUS_RATE
  const health = Math.max(0, gross - zus) * PL_HEALTH_RATE
  const taxBase = Math.max(0, gross - zus - PL_EMPLOYEE_COSTS_MONTHLY)
  let pit: number
  if (taxBase <= PL_BRACKET_CEILING_MONTHLY) {
    pit = taxBase * PL_LOWER_RATE
  } else {
    pit =
      PL_BRACKET_CEILING_MONTHLY * PL_LOWER_RATE +
      (taxBase - PL_BRACKET_CEILING_MONTHLY) * PL_UPPER_RATE
  }
  pit = Math.max(0, pit - PL_TAX_CREDIT_MONTHLY)
  return Math.max(0, gross - zus - health - pit)
}

/** Marginal PIT rate on the next zł of deductible contribution. */
export function pitMarginalRatePl(grossMonthly: number): number {
  const taxBase = Math.max(0, grossMonthly * (1 - PL_ZUS_RATE) - PL_EMPLOYEE_COSTS_MONTHLY)
  return taxBase <= PL_BRACKET_CEILING_MONTHLY ? PL_LOWER_RATE : PL_UPPER_RATE
}

// Stylised JDG (jednoosobowa działalność gospodarcza) regimes — not statutory-
// complete. Treats the salary input as monthly revenue (faktura). All three
// regimes share a stylised ZUS minimum-base figure (~1 600 PLN/mo, 2024 small-
// base level for the social leg) and the same PLN-rounded numbers used in the
// employee model. Health-insurance contributions differ per regime: ryczałt is
// banded by yearly revenue, liniowy is 4.9% of profit, skala is 9% of profit
// (both with a minimum-wage floor).
const PL_JDG_ZUS_MONTHLY = 1_600
const PL_JDG_HEALTH_MIN_MONTHLY = 314
const PL_JDG_EXPENSE_LUMP_RATE = 0.1 // 10% stylised cost lump for liniowy / skala
const PL_RYCZALT_RATE = 0.12
const PL_RYCZALT_HEALTH_BAND_1_MONTHLY = 376
const PL_RYCZALT_HEALTH_BAND_2_MONTHLY = 626
const PL_RYCZALT_HEALTH_BAND_3_MONTHLY = 1_128
const PL_RYCZALT_BAND_1_YEARLY_CAP = 60_000
const PL_RYCZALT_BAND_2_YEARLY_CAP = 300_000
const PL_LINIOWY_RATE = 0.19
const PL_LINIOWY_HEALTH_RATE = 0.049
const PL_SKALA_HEALTH_RATE = 0.09

interface RyczaltBandInfo {
  band: 1 | 2 | 3
  flat: number
}

function ryczaltHealthBandFor(grossMonthly: number): RyczaltBandInfo {
  const yearly = Math.max(0, grossMonthly) * 12
  if (yearly <= PL_RYCZALT_BAND_1_YEARLY_CAP)
    return { band: 1, flat: PL_RYCZALT_HEALTH_BAND_1_MONTHLY }
  if (yearly <= PL_RYCZALT_BAND_2_YEARLY_CAP)
    return { band: 2, flat: PL_RYCZALT_HEALTH_BAND_2_MONTHLY }
  return { band: 3, flat: PL_RYCZALT_HEALTH_BAND_3_MONTHLY }
}

function netJdgRyczalt(gross: number): number {
  if (gross <= 0) return 0
  const pit = gross * PL_RYCZALT_RATE
  const health = ryczaltHealthBandFor(gross).flat
  return Math.max(0, gross - pit - PL_JDG_ZUS_MONTHLY - health)
}

function ryczaltBreakdownNote(grossMonthly: number): MsgDescriptor {
  const info = ryczaltHealthBandFor(grossMonthly)
  return msg(`countries:pl.contractor.modes.ryczalt-12.band${info.band}`, {
    flat: info.flat.toLocaleString('pl-PL'),
  })
}

function netJdgLiniowy(gross: number): number {
  if (gross <= 0) return 0
  const profit = Math.max(0, gross * (1 - PL_JDG_EXPENSE_LUMP_RATE))
  const pit = profit * PL_LINIOWY_RATE
  const health = Math.max(PL_JDG_HEALTH_MIN_MONTHLY, profit * PL_LINIOWY_HEALTH_RATE)
  return Math.max(0, gross - pit - PL_JDG_ZUS_MONTHLY - health)
}

function netJdgSkala(gross: number): number {
  if (gross <= 0) return 0
  const profit = Math.max(0, gross * (1 - PL_JDG_EXPENSE_LUMP_RATE))
  const taxBase = profit // no separate kuop here; kwota wolna modelled via the flat credit
  let pit: number
  if (taxBase <= PL_BRACKET_CEILING_MONTHLY) {
    pit = taxBase * PL_LOWER_RATE
  } else {
    pit =
      PL_BRACKET_CEILING_MONTHLY * PL_LOWER_RATE +
      (taxBase - PL_BRACKET_CEILING_MONTHLY) * PL_UPPER_RATE
  }
  pit = Math.max(0, pit - PL_TAX_CREDIT_MONTHLY)
  const health = Math.max(PL_JDG_HEALTH_MIN_MONTHLY, profit * PL_SKALA_HEALTH_RATE)
  return Math.max(0, gross - pit - PL_JDG_ZUS_MONTHLY - health)
}

const PLN: CurrencyDef = {
  code: 'PLN',
  symbol: 'zł',
  symbolPosition: 'suffix',
  locale: 'pl-PL',
}

export const pl: CountryProfile = {
  id: 'pl',
  nameKey: 'countries:pl.name',
  flag: '🇵🇱',
  currency: PLN,
  demographics: { currentAge: 25, retireAge: 65, lifeExpectancy: 79 },
  // Macro defaults: GUS average gross wage 2024; CPI 2025; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 8_200,
    necessaryExpensesMonthly: 3_500,
    statePensionMonthly: 3_200,
  },
  inflationAnnual: 0.038,
  inflationVolatility: { sigma: 0.025, persistence: 0.6 },
  retirementReturnAnnual: 0.035,
  netSalary: netSalaryPl,
  payrollBreakdownNoteKey: 'countries:pl.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:pl.contractor.checkboxLabel',
    modes: [
      {
        key: 'ryczalt-12',
        labelKey: 'countries:pl.contractor.modes.ryczalt-12.label',
        netSalary: netJdgRyczalt,
        breakdownNote: ryczaltBreakdownNote,
      },
      {
        key: 'liniowy-19',
        labelKey: 'countries:pl.contractor.modes.liniowy-19.label',
        netSalary: netJdgLiniowy,
        breakdownNote: { key: 'countries:pl.contractor.modes.liniowy-19.breakdownNote' },
      },
      {
        key: 'skala-12-32',
        labelKey: 'countries:pl.contractor.modes.skala-12-32.label',
        netSalary: netJdgSkala,
        breakdownNote: { key: 'countries:pl.contractor.modes.skala-12-32.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:pl.statePensionLabel',
  statePensionLabelGloss: 'emerytura',
  statePensionProviderKey: 'countries:pl.statePensionProvider',
  statePensionProviderGloss: 'zus',
  livingStandardsMonthly: { modest: 3_500, middle: 5_900, comfortable: 8_000, ceiling: 11_000 },
  products: [
    {
      key: 'ppk',
      nameKey: 'countries:pl.products.ppk.name',
      nameGloss: 'ppk',
      shortNameKey: 'countries:pl.products.ppk.shortName',
      accent: '#c8553d',
      taxCategory: 'taxFree',
      defaultMonthly: 170,
      defaultReturnRate: 0.05,
      defaultFees: 0.005, // PPK fund fees statutorily capped near 0.5%
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:pl.products.ppk.note',
      info: { key: 'countries:pl.products.ppk.info', link: 'https://www.mojeppk.pl/' },
      infoWithdrawTax: { key: 'countries:pl.products.ppk.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:pl.products.ppk.infoContributionBenefits' },
    },
    {
      key: 'ike',
      nameKey: 'countries:pl.products.ike.name',
      nameGloss: 'ike',
      shortNameKey: 'countries:pl.products.ike.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 250,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:pl.products.ike.note',
      info: { key: 'countries:pl.products.ike.info' },
      infoWithdrawTax: { key: 'countries:pl.products.ike.infoWithdrawTax' },
    },
    {
      key: 'ikze',
      nameKey: 'countries:pl.products.ikze.name',
      nameGloss: 'ikze',
      shortNameKey: 'countries:pl.products.ikze.shortName',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 180,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.1,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:pl.products.ikze.note',
      info: { key: 'countries:pl.products.ikze.info' },
      infoWithdrawTax: { key: 'countries:pl.products.ikze.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:pl.products.ikze.infoContributionBenefits' },
    },
    {
      key: 'brokerage',
      nameKey: 'countries:pl.products.brokerage.name',
      shortNameKey: 'countries:pl.products.brokerage.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 300,
      defaultReturnRate: 0.07,
      defaultFees: 0.002,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      noteKey: 'countries:pl.products.brokerage.note',
      info: { key: 'countries:pl.products.brokerage.info' },
      infoReturnRate: { key: 'countries:pl.products.brokerage.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:pl.products.brokerage.infoWithdrawTax' },
    },
    {
      key: 'lokaty',
      nameKey: 'countries:pl.products.lokaty.name',
      shortNameKey: 'countries:pl.products.lokaty.shortName',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 150,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      noteKey: 'countries:pl.products.lokaty.note',
      info: { key: 'countries:pl.products.lokaty.info' },
      infoReturnRate: { key: 'countries:pl.products.lokaty.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:pl.products.lokaty.infoWithdrawTax' },
    },
    {
      key: 'obligacje',
      nameKey: 'countries:pl.products.obligacje.name',
      shortNameKey: 'countries:pl.products.obligacje.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultFees: 0,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:pl.products.obligacje.note',
      info: {
        key: 'countries:pl.products.obligacje.info',
        link: 'https://www.obligacjeskarbowe.pl/',
      },
      infoReturnRate: { key: 'countries:pl.products.obligacje.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:pl.products.obligacje.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRatePl),
    taxDeductionPools: [
      {
        id: 'pl-ikze',
        annualCap: 10_407,
        eligibleKeys: ['ikze'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'ppk',
        defaultMatchRate: 0.015,
        enabledByDefault: false,
      },
    ],
    stateSubsidies: [
      {
        productKey: 'ppk',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 240,
          rate: 1,
          maxAnnualSubsidy: 240,
          inflationLinkedCaps: true,
        },
      },
    ],
  },
}
