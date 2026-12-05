import { msg, type MsgDescriptor } from '../msg'
import { withoutState } from '../tax'
import type { CountryProfile } from './types'

// Simplified Czech payroll → net; not statutory-complete. Tuned for UI defaults.
const SOCIAL_RATE = 0.071
const HEALTH_RATE = 0.045
// 23% rate applies above ≈ 36× the average wage per year (≈ 1 680 000 Kč/yr,
// i.e. 140 000 Kč/mo). One constant for both the employee and OSVČ regimes so
// the two payroll paths can't drift apart.
const INCOME_TAX_23_THRESHOLD_MONTHLY = 140_000
const INCOME_TAX_THRESHOLD = INCOME_TAX_23_THRESHOLD_MONTHLY
const INCOME_TAX_LOW = 0.15
const INCOME_TAX_HIGH = 0.23
const MONTHLY_TAX_CREDIT = 2_570

function netSalaryCz(gross: number): number {
  if (gross <= 0) return 0
  const si = gross * SOCIAL_RATE
  const hi = gross * HEALTH_RATE
  let tax: number
  if (gross <= INCOME_TAX_THRESHOLD) tax = gross * INCOME_TAX_LOW
  else
    tax = INCOME_TAX_THRESHOLD * INCOME_TAX_LOW + (gross - INCOME_TAX_THRESHOLD) * INCOME_TAX_HIGH
  tax = Math.max(0, tax - MONTHLY_TAX_CREDIT)
  return Math.max(0, gross - si - hi - tax)
}

// Stylised OSVČ regimes — not statutory-complete. Treats the salary input as
// monthly revenue (faktura). Paušální daň figures track the 2024–25 statutory
// monthly flat payments (income tax + social + health bundled). Bands are
// keyed off yearly revenue, so the active band is deduced from `salary × 12`.
const PAUSAL_BAND_1_MONTHLY = 8_716
const PAUSAL_BAND_2_MONTHLY = 16_745
const PAUSAL_BAND_3_MONTHLY = 27_139
const PAUSAL_BAND_1_YEARLY_CAP = 1_000_000
const PAUSAL_BAND_2_YEARLY_CAP = 1_500_000
const PAUSAL_BAND_3_YEARLY_CAP = 2_000_000
// Income-tax regime: 15% up to ≈ 1 680 000 Kč/yr revenue (≈ 36× average wage,
// 140 000 Kč/mo), 23% above — same statutory threshold as the employee path.
const OSVC_INCOME_TAX_MONTHLY_THRESHOLD = INCOME_TAX_23_THRESHOLD_MONTHLY

type PausalBandInfo =
  | { kind: 'band'; band: 1 | 2 | 3; flat: number; cap: number }
  | { kind: 'overflow' }

function pausalBandFor(grossMonthly: number): PausalBandInfo {
  const yearly = Math.max(0, grossMonthly) * 12
  if (yearly <= PAUSAL_BAND_1_YEARLY_CAP)
    return { kind: 'band', band: 1, flat: PAUSAL_BAND_1_MONTHLY, cap: PAUSAL_BAND_1_YEARLY_CAP }
  if (yearly <= PAUSAL_BAND_2_YEARLY_CAP)
    return { kind: 'band', band: 2, flat: PAUSAL_BAND_2_MONTHLY, cap: PAUSAL_BAND_2_YEARLY_CAP }
  if (yearly <= PAUSAL_BAND_3_YEARLY_CAP)
    return { kind: 'band', band: 3, flat: PAUSAL_BAND_3_MONTHLY, cap: PAUSAL_BAND_3_YEARLY_CAP }
  return { kind: 'overflow' }
}

function netOsvcIncomeTax(gross: number): number {
  if (gross <= 0) return 0
  const lowBand = Math.min(gross, OSVC_INCOME_TAX_MONTHLY_THRESHOLD)
  const highBand = Math.max(0, gross - OSVC_INCOME_TAX_MONTHLY_THRESHOLD)
  const tax = lowBand * 0.15 + highBand * 0.23
  return Math.max(0, gross - tax)
}

function netOsvcPausalAuto(gross: number): number {
  if (gross <= 0) return 0
  const info = pausalBandFor(gross)
  if (info.kind === 'overflow') return netOsvcIncomeTax(gross)
  return Math.max(0, gross - info.flat)
}

function pausalBreakdownNote(grossMonthly: number): MsgDescriptor {
  const info = pausalBandFor(grossMonthly)
  if (info.kind === 'overflow') return msg('countries:cz.contractor.modes.pausal.overflow')
  return msg('countries:cz.contractor.modes.pausal.band', {
    band: info.band,
    capMillions: String(info.cap / 1_000_000),
    flat: info.flat.toLocaleString('cs-CZ'),
  })
}

/** Marginal PIT rate on the next Kč of deductible pension contributions. */
export function pitMarginalRateCz(grossMonthly: number): number {
  return grossMonthly <= INCOME_TAX_THRESHOLD ? INCOME_TAX_LOW : INCOME_TAX_HIGH
}

export const cz: CountryProfile = {
  id: 'cz',
  nameKey: 'countries:cz.name',
  flag: '🇨🇿',
  currency: {
    code: 'CZK',
    symbol: 'Kč',
    symbolPosition: 'suffix',
    locale: 'cs-CZ',
  },
  demographics: { currentAge: 20, retireAge: 53, lifeExpectancy: 80 },
  // Macro defaults: CZSO average gross wage Q4 2025; CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 52_000,
    necessaryExpensesMonthly: 20_000,
    statePensionMonthly: 21_000,
  },
  inflationAnnual: 0.024,
  inflationVolatility: { sigma: 0.018, persistence: 0.55 },
  retirementReturnAnnual: 0.03,
  netSalary: netSalaryCz,
  payrollBreakdownNoteKey: 'countries:cz.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:cz.contractor.checkboxLabel',
    modes: [
      {
        key: 'pausal',
        labelKey: 'countries:cz.contractor.modes.pausal.label',
        netSalary: netOsvcPausalAuto,
        breakdownNote: pausalBreakdownNote,
      },
      {
        key: 'income-tax',
        labelKey: 'countries:cz.contractor.modes.income-tax.label',
        netSalary: netOsvcIncomeTax,
        breakdownNote: { key: 'countries:cz.contractor.modes.income-tax.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:cz.statePensionLabel',
  statePensionLabelGloss: 'duchod',
  statePensionProviderKey: 'countries:cz.statePensionProvider',
  statePensionProviderGloss: 'cssz',
  livingStandardsMonthly: { modest: 20_000, middle: 41_000, comfortable: 55_000, ceiling: 76_000 },
  products: [
    {
      key: 'stocks',
      nameKey: 'countries:cz.products.stocks.name',
      shortNameKey: 'countries:cz.products.stocks.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 1800,
      defaultReturnRate: 0.07,
      defaultFees: 0.002, // passive global-equity ETF
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.35,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      noteKey: 'countries:cz.products.stocks.note',
      info: {
        key: 'countries:cz.products.stocks.info',
        link: 'https://financnisprava.gov.cz/cs/financni-sprava/media-a-verejnost/tiskove-zpravy-gfr/tiskove-zpravy-2026/danove-novinky-pro-rok-2026',
      },
      infoReturnRate: { key: 'countries:cz.products.stocks.infoReturnRate' },
      infoWithdrawTax: {
        key: 'countries:cz.products.stocks.infoWithdrawTax',
        link: 'https://financnisprava.gov.cz/cs/financni-sprava/media-a-verejnost/tiskove-zpravy-gfr/tiskove-zpravy-2026/danove-novinky-pro-rok-2026',
      },
    },
    {
      key: 'dip',
      nameKey: 'countries:cz.products.dip.name',
      nameGloss: 'dip',
      shortNameKey: 'countries:cz.products.dip.shortName',
      accent: '#c8553d',
      taxCategory: 'taxFree',
      defaultMonthly: 900,
      defaultReturnRate: 0.06,
      defaultFees: 0.008, // regulated DIP funds — typical TER
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.18,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      noteKey: 'countries:cz.products.dip.note',
      info: {
        key: 'countries:cz.products.dip.info',
        link: 'https://cs.wikipedia.org/wiki/Dlouhodobý_investiční_produkt',
      },
      infoReturnRate: { key: 'countries:cz.products.dip.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:cz.products.dip.infoWithdrawTax' },
    },
    {
      key: 'dps',
      nameKey: 'countries:cz.products.dps.name',
      nameGloss: 'dps',
      shortNameKey: 'countries:cz.products.dps.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 700,
      defaultReturnRate: 0.04,
      defaultFees: 0.008, // statutory cap on DPS fund fees
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.14,
      factorMix: { equity: 0.25, bonds: 0.65, cash: 0.1 },
      noteKey: 'countries:cz.products.dps.note',
      info: {
        key: 'countries:cz.products.dps.info',
        link: 'https://cs.wikipedia.org/wiki/Doplňkové_penzijní_spoření_v_Česku',
      },
      infoReturnRate: { key: 'countries:cz.products.dps.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:cz.products.dps.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:cz.products.dps.infoContributionBenefits' },
    },
    {
      key: 'savings',
      nameKey: 'countries:cz.products.savings.name',
      shortNameKey: 'countries:cz.products.savings.shortName',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 400,
      defaultReturnRate: 0.025,
      defaultFees: 0, // bank-administered, no fund TER
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.09,
      factorMix: { equity: 0.0, bonds: 0.3, cash: 0.7 },
      noteKey: 'countries:cz.products.savings.note',
      info: {
        key: 'countries:cz.products.savings.info',
        link: 'https://www.stavebky.cz/statni-podpora-historie-vyvoje-podminek/',
      },
      infoReturnRate: { key: 'countries:cz.products.savings.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:cz.products.savings.infoWithdrawTax' },
    },
    {
      key: 'insurance',
      nameKey: 'countries:cz.products.insurance.name',
      shortNameKey: 'countries:cz.products.insurance.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxFree',
      defaultMonthly: 200,
      defaultReturnRate: 0.03,
      defaultFees: 0.02, // investment life-insurance wrappers are notoriously expensive
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.04,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      noteKey: 'countries:cz.products.insurance.note',
      info: { key: 'countries:cz.products.insurance.info' },
      infoReturnRate: { key: 'countries:cz.products.insurance.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:cz.products.insurance.infoWithdrawTax' },
    },
    {
      key: 'bonds',
      nameKey: 'countries:cz.products.bonds.name',
      shortNameKey: 'countries:cz.products.bonds.shortName',
      accent: '#36a2b4', // --teal
      taxCategory: 'taxable',
      defaultMonthly: 300,
      defaultReturnRate: 0.045,
      defaultFees: 0,
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:cz.products.bonds.note',
      info: {
        key: 'countries:cz.products.bonds.info',
        link: 'https://www.mfcr.cz/cs/financni-trhy/dluhova-agenda/statni-dluhopisy',
      },
      infoReturnRate: { key: 'countries:cz.products.bonds.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:cz.products.bonds.infoWithdrawTax' },
    },
    {
      key: 'deposits',
      nameKey: 'countries:cz.products.deposits.name',
      shortNameKey: 'countries:cz.products.deposits.shortName',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 500,
      defaultReturnRate: 0.02,
      defaultFees: 0,
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      noteKey: 'countries:cz.products.deposits.note',
      info: { key: 'countries:cz.products.deposits.info' },
      infoReturnRate: { key: 'countries:cz.products.deposits.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:cz.products.deposits.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateCz),
    taxDeductionPools: [
      {
        id: 'cz-pension-deduction',
        annualCap: 48_000,
        eligibleKeys: ['dip', 'dps', 'insurance'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'dps',
        defaultMatchRate: 0.03,
        enabledByDefault: false,
      },
    ],
    stateSubsidies: [
      {
        productKey: 'dps',
        kind: {
          type: 'dpsBand',
          minMonthly: 1700,
          maxBandMonthly: 1700,
          rate: 0.2,
          maxMonthlyBonus: 340,
        },
      },
      {
        productKey: 'savings',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 20_000,
          rate: 0.05,
          maxAnnualSubsidy: 1_000,
          inflationLinkedCaps: true,
        },
      },
    ],
  },
}
