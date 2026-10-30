import type { AppState } from '../types'
import type { CountryProfile } from './types'

// Simplified Ukrainian payroll → net. Employee pays personal income tax (PIT) 18% and
// military tax 5% on gross. The unified social contribution (ESV) is paid by the
// employer on top of gross and is not deducted from the employee's pay.
const PIT_RATE = 0.18
const MILITARY_TAX_RATE = 0.05

function netSalaryUa(gross: number): number {
  if (gross <= 0) return 0
  const pit = gross * PIT_RATE
  const mil = gross * MILITARY_TAX_RATE
  return Math.max(0, gross - pit - mil)
}

// Stylised ФОП regimes — not statutory-complete. Treats the salary input as
// monthly revenue (виторг). Numbers track 2025 wartime rates: 5% military tax,
// minimum ESV ~1 760 ₴/mo, єдиний податок as fixed amounts for groups 1–2 and
// 5% of revenue for group 3.
const ESV_MIN_MONTHLY = 1_760 // unified social contribution, minimum
const FOP_GROUP_1_UNIFIED_TAX_MONTHLY = 302 // 10% of subsistence min, stylised
const FOP_GROUP_2_UNIFIED_TAX_MONTHLY = 1_600 // 20% of minimum wage, stylised
const FOP_GROUP_3_UNIFIED_TAX_RATE = 0.05

function netFopGroup1(gross: number): number {
  if (gross <= 0) return 0
  // Group 1 doesn't owe ESV during wartime exemption; military tax 5% on revenue still applies in practice.
  const tax = FOP_GROUP_1_UNIFIED_TAX_MONTHLY + gross * MILITARY_TAX_RATE
  return Math.max(0, gross - tax)
}
function netFopGroup2(gross: number): number {
  if (gross <= 0) return 0
  const tax = FOP_GROUP_2_UNIFIED_TAX_MONTHLY + ESV_MIN_MONTHLY + gross * MILITARY_TAX_RATE
  return Math.max(0, gross - tax)
}
function netFopGroup3(gross: number): number {
  if (gross <= 0) return 0
  const unified = gross * FOP_GROUP_3_UNIFIED_TAX_RATE
  const military = gross * MILITARY_TAX_RATE
  return Math.max(0, gross - unified - military - ESV_MIN_MONTHLY)
}

/** Marginal PIT on the next ₴ of deductible NPF/НСЖ contributions. Military tax is not refunded. */
export function pitMarginalRateUa(grossMonthly: number, state: AppState): number {
  void grossMonthly
  void state
  return PIT_RATE
}

export const ua: CountryProfile = {
  id: 'ua',
  nameKey: 'countries:ua.name',
  flag: '🇺🇦',
  currency: {
    code: 'UAH',
    symbol: '₴',
    symbolPosition: 'suffix',
    locale: 'uk-UA',
  },
  demographics: { currentAge: 25, retireAge: 60, lifeExpectancy: 73 },
  // Macro defaults: Ukrstat average wage mid-2025; NBU CPI 2025; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 26_500,
    necessaryExpensesMonthly: 14_000,
    statePensionMonthly: 5_500,
  },
  inflationAnnual: 0.08,
  // 2014 spike (~25%) and 2022 spike (~27%) on top of ~10% baseline; high σ, moderate persistence.
  inflationVolatility: { sigma: 0.07, persistence: 0.65 },
  retirementReturnAnnual: 0.04,
  netSalary: netSalaryUa,
  payrollBreakdownNoteKey: 'countries:ua.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:ua.contractor.checkboxLabel',
    modes: [
      {
        key: 'fop-3',
        labelKey: 'countries:ua.contractor.modes.fop-3.label',
        netSalary: netFopGroup3,
        breakdownNote: { key: 'countries:ua.contractor.modes.fop-3.breakdownNote' },
      },
      {
        key: 'fop-2',
        labelKey: 'countries:ua.contractor.modes.fop-2.label',
        netSalary: netFopGroup2,
        breakdownNote: { key: 'countries:ua.contractor.modes.fop-2.breakdownNote' },
      },
      {
        key: 'fop-1',
        labelKey: 'countries:ua.contractor.modes.fop-1.label',
        netSalary: netFopGroup1,
        breakdownNote: { key: 'countries:ua.contractor.modes.fop-1.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:ua.statePensionLabel',
  statePensionLabelGloss: 'derzhavnaPensiya',
  statePensionProviderKey: 'countries:ua.statePensionProvider',
  statePensionProviderGloss: 'pfu',
  livingStandardsMonthly: { modest: 14_000, middle: 20_500, comfortable: 28_000, ceiling: 38_000 },
  products: [
    {
      key: 'stocks',
      nameKey: 'countries:ua.products.stocks.name',
      shortNameKey: 'countries:ua.products.stocks.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 3_000,
      defaultReturnRate: 0.08,
      defaultFees: 0.002,
      returnModel: 'fxBlended',
      defaultAssetReturn: 0.07,
      foreignCurrencyCode: 'USD',
      defaultTaxRate: 0.23,
      defaultAllocationShare: 0.35,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      noteKey: 'countries:ua.products.stocks.note',
      info: { key: 'countries:ua.products.stocks.info' },
      infoReturnRate: { key: 'countries:ua.products.stocks.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:ua.products.stocks.infoWithdrawTax' },
    },
    {
      key: 'npf',
      nameKey: 'countries:ua.products.npf.name',
      nameGloss: 'npf',
      shortNameKey: 'countries:ua.products.npf.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 1_500,
      defaultReturnRate: 0.06,
      defaultFees: 0.012,
      defaultTaxRate: 0.18,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.2, bonds: 0.6, cash: 0.2 },
      noteKey: 'countries:ua.products.npf.note',
      info: {
        key: 'countries:ua.products.npf.info',
        link: 'https://www.nssmc.gov.ua/en/for-market-participants/profuchasnykam/1177147-2/',
      },
      infoReturnRate: { key: 'countries:ua.products.npf.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:ua.products.npf.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:ua.products.npf.infoContributionBenefits' },
    },
    {
      key: 'ovdp',
      nameKey: 'countries:ua.products.ovdp.name',
      shortNameKey: 'countries:ua.products.ovdp.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxable',
      defaultMonthly: 1_000,
      defaultReturnRate: 0.14,
      defaultFees: 0,
      defaultTaxRate: 0.05,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:ua.products.ovdp.note',
      info: { key: 'countries:ua.products.ovdp.info', link: 'https://mof.gov.ua/en/ovdp' },
      infoReturnRate: { key: 'countries:ua.products.ovdp.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:ua.products.ovdp.infoWithdrawTax' },
    },
    {
      key: 'insurance',
      nameKey: 'countries:ua.products.insurance.name',
      shortNameKey: 'countries:ua.products.insurance.shortName',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 600,
      defaultReturnRate: 0.05,
      defaultFees: 0.025, // НСЖ products carry heavy commission loads
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      noteKey: 'countries:ua.products.insurance.note',
      info: { key: 'countries:ua.products.insurance.info' },
      infoReturnRate: { key: 'countries:ua.products.insurance.infoReturnRate' },
      infoContributionBenefits: { key: 'countries:ua.products.insurance.infoContributionBenefits' },
    },
    {
      key: 'deposits',
      nameKey: 'countries:ua.products.deposits.name',
      shortNameKey: 'countries:ua.products.deposits.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 1_500,
      defaultReturnRate: 0.12,
      defaultFees: 0,
      defaultTaxRate: 0.23,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      noteKey: 'countries:ua.products.deposits.note',
      info: {
        key: 'countries:ua.products.deposits.info',
        link: 'https://www.fg.gov.ua/zakhist-prav-vkladnikiv',
      },
      infoReturnRate: { key: 'countries:ua.products.deposits.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:ua.products.deposits.infoWithdrawTax' },
    },
    {
      key: 'crypto',
      nameKey: 'countries:ua.products.crypto.name',
      shortNameKey: 'countries:ua.products.crypto.shortName',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 500,
      defaultReturnRate: 0.1,
      defaultFees: 0,
      defaultTaxRate: 0.23,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      noteKey: 'countries:ua.products.crypto.note',
      info: { key: 'countries:ua.products.crypto.info' },
      infoReturnRate: { key: 'countries:ua.products.crypto.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:ua.products.crypto.infoWithdrawTax' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalRateUa,
    taxDeductionPools: [
      {
        // Stylised: tracks the PSP limit (subsistence × 1.4 ≈ 4 200 ₴/mo) × 12.
        // The statutory rule is more nuanced (per-month eligibility, family-member share),
        // but a single inflation-linked annual cap captures the headline benefit.
        id: 'ua-pension-credit',
        annualCap: 50_400,
        eligibleKeys: ['npf', 'insurance'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'npf',
        defaultMatchRate: 0.03,
        enabledByDefault: false,
      },
    ],
  },
}
