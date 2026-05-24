import { GlossaryLink } from '../../components/GlossaryLink'
import { gl } from '../glossary'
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
  name: 'Ukraine',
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
  payrollBreakdownNote: (
    <>
      <GlossaryLink term="pit" /> 18% · <GlossaryLink term="militaryTax" /> 5% (
      <GlossaryLink term="esv" /> is paid by employer on top of gross)
    </>
  ),
  contractor: {
    checkboxLabel: (
      <>
        Working as <GlossaryLink term="fop">ФОП</GlossaryLink> (individual contractor)
      </>
    ),
    modes: [
      {
        key: 'fop-3',
        label: (
          <>
            <GlossaryLink term="fop">ФОП</GlossaryLink> Group 3 (5% єдиний податок)
          </>
        ),
        netSalary: netFopGroup3,
        breakdownNote: (
          <>
            <GlossaryLink term="yedynyiPodatok" /> 5% · <GlossaryLink term="militaryTax" /> 5% · min{' '}
            <GlossaryLink term="esv" /> 1 760 ₴/mo
          </>
        ),
      },
      {
        key: 'fop-2',
        label: (
          <>
            <GlossaryLink term="fop">ФОП</GlossaryLink> Group 2 (fixed)
          </>
        ),
        netSalary: netFopGroup2,
        breakdownNote: (
          <>
            <GlossaryLink term="yedynyiPodatok" /> ~1 600 ₴/mo · min <GlossaryLink term="esv" /> 1
            760 ₴/mo · <GlossaryLink term="militaryTax" /> 5%
          </>
        ),
      },
      {
        key: 'fop-1',
        label: (
          <>
            <GlossaryLink term="fop">ФОП</GlossaryLink> Group 1 (fixed, small retail/services)
          </>
        ),
        netSalary: netFopGroup1,
        breakdownNote: (
          <>
            <GlossaryLink term="yedynyiPodatok" /> ~302 ₴/mo · <GlossaryLink term="militaryTax" />{' '}
            5% (
            <GlossaryLink term="esv" /> waived under wartime relief)
          </>
        ),
      },
    ],
  },
  statePensionLabel: 'пенсія',
  statePensionProvider: 'PFU',
  livingStandardsMonthly: { modest: 14_000, middle: 20_500, comfortable: 28_000, ceiling: 38_000 },
  products: [
    {
      key: 'stocks',
      name: 'Stocks (foreign broker)',
      shortName: 'Stocks',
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
      note: '18% PIT + 5% military tax on realised gains',
      info: {
        title: 'Stocks / foreign brokerage',
        body: `Self-directed portfolio at an international broker (Interactive Brokers, Freedom Finance, etc.). Foreign-source investment income is reported in your annual declaration and taxed at <strong>18% ${gl('pit')} + 5% ${gl('militaryTax')} = 23%</strong> on realised gains and dividends. Most flexible long-term bucket; currency-diversified by default.`,
      },
      infoReturnRate: {
        title: 'Stocks — expected annual return',
        body: `In <strong>${gl('fx', 'FX')}-adjusted</strong> mode, enter the expected return on the foreign asset (e.g. <strong>6–9% nominal</strong> for global equities in USD) and UAH/USD drift (linked to your inflation assumption by default). The app derives the effective nominal return in <strong>₴</strong>: (1 + asset) × (1 + ${gl('fx')}) − 1. Switch to <strong>simple</strong> mode to enter one blended ₴ rate directly.`,
      },
      infoWithdrawTax: {
        title: 'Stocks — withdrawal tax',
        body: `<strong>23%</strong> on realised gains and dividends (18% ${gl('pit')} + 5% ${gl('militaryTax')}), declared annually. No equivalent of the Czech 3-year holding exemption.`,
      },
    },
    {
      key: 'npf',
      name: 'НПФ (private pension)',
      shortName: 'НПФ',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 1_500,
      defaultReturnRate: 0.06,
      defaultFees: 0.012,
      defaultTaxRate: 0.18,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.2, bonds: 0.6, cash: 0.2 },
      note: 'Contributions deductible up to a salary-based cap',
      info: {
        title: 'Недержавний пенсійний фонд (НПФ)',
        body: `Voluntary private pension scheme (${gl('npf')}) regulated by the National Securities and Stock Market Commission (NSSMC / НКЦПФР). Personal contributions qualify for a <strong>${gl('psp', 'tax social benefit')}</strong> reducing ${gl('pit')} on the amount paid in, up to a ${gl('cap')} tied to the minimum wage. Payouts after retirement age are taxed at <strong>60% of the standard ${gl('pit')} rate</strong> (effectively ≈ 10.8%) plus ${gl('militaryTax')}.`,
        link: 'https://www.nssmc.gov.ua/en/for-market-participants/profuchasnykam/1177147-2/',
        linkText: 'NSSMC: NPF administrators',
      },
      infoReturnRate: {
        title: 'НПФ — expected annual return',
        body: 'Conservative or balanced NPF funds typically target <strong>4–8% nominal</strong>. Funds invest mostly in domestic government bonds and bank deposits, so returns track UAH interest rates.',
      },
      infoWithdrawTax: {
        title: 'НПФ — withdrawal tax',
        body: `At retirement, payouts are taxed at <strong>60% × 18% ≈ 10.8% ${gl('pit')}</strong> plus <strong>5% ${gl('militaryTax')}</strong> — roughly <strong>16%</strong> blended on the gross draw. Early withdrawal forfeits the tax benefits and is taxed at the standard 23%.`,
      },
      infoContributionBenefits: {
        title: 'НПФ — tax social benefit & optional employer match',
        body: `Personal ${gl('npf')} premiums qualify for a tax credit (податкова знижка) that refunds <strong>18% ${gl('pit')}</strong> on contributions, up to a shared annual ${gl('cap')} of roughly <strong>50 400 ₴/yr</strong> with ${gl('nsz')} (≈ subsistence × 1.4 × 12, inflation-linked). The ${gl('militaryTax')} 5% is not refunded. Some employers add an optional ${gl('employerMatch', 'employer match')} — enable it under this row.`,
      },
    },
    {
      key: 'ovdp',
      name: 'ОВДП (gov. bonds)',
      shortName: 'ОВДП',
      accent: '#6b8e4e',
      taxCategory: 'taxable',
      defaultMonthly: 1_000,
      defaultReturnRate: 0.14,
      defaultFees: 0,
      defaultTaxRate: 0.05,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: 'Coupon exempt from PIT, only 5% military tax',
      info: {
        title: 'ОВДП — облігації внутрішньої державної позики',
        body: `Domestic government bonds (${gl('ovdp')}) issued by the Ministry of Finance, available in UAH, USD and EUR. Coupon income is <strong>exempt from ${gl('pit')} (18%)</strong> — only the <strong>5% ${gl('militaryTax')}</strong> applies. Considered the lowest-risk hryvnia instrument; popular through bank apps (Privat24, monobank).`,
        link: 'https://mof.gov.ua/en/ovdp',
        linkText: 'Ministry of Finance: domestic bonds',
      },
      infoReturnRate: {
        title: 'ОВДП — expected annual return',
        body: 'UAH OVDP yields move with the NBU policy rate — recently <strong>13–18%</strong> nominal. Foreign-currency OVDP yield <strong>3–5%</strong> in USD/EUR. Nominal hryvnia returns are high but largely offset by inflation over long horizons.',
      },
      infoWithdrawTax: {
        title: 'ОВДП — withdrawal tax',
        body: `<strong>0% ${gl('pit')}</strong> on the coupon; only <strong>5% ${gl('militaryTax')}</strong> applies. Capital gains from secondary-market sales are taxed at the standard 23%.`,
      },
    },
    {
      key: 'insurance',
      name: 'НСЖ (life insurance)',
      shortName: 'НСЖ',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 600,
      defaultReturnRate: 0.05,
      defaultFees: 0.025, // НСЖ products carry heavy commission loads
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      note: 'Premiums deductible up to a salary-based cap',
      info: {
        title: 'Накопичувальне страхування життя (НСЖ)',
        body: `Endowment-style life insurance (${gl('nsz')}) with a savings component. Premiums qualify for the same <strong>${gl('psp', 'tax social benefit')}</strong> as ${gl('npf')} contributions (shared ${gl('cap')}). Payouts at the end of the contract are tax-free up to the cumulative premiums paid; investment income above premiums is taxed at the standard rate. Fees and commissions tend to be high — compare carefully with ${gl('npf')}.`,
      },
      infoReturnRate: {
        title: 'НСЖ — expected return',
        body: 'Guaranteed portion typically <strong>3–4%</strong>; total return including bonuses rarely exceeds <strong>5–6%</strong> after fees. Often quoted on premiums net of commissions — read the contract carefully.',
      },
      infoContributionBenefits: {
        title: 'НСЖ — tax social benefit',
        body: `${gl('nsz')} premiums share the same <strong>50 400 ₴/yr</strong> annual ${gl('cap')} with ${gl('npf')} for the ${gl('psp', 'tax credit')}, refunding <strong>18% ${gl('pit')}</strong>. The cap is inflation-linked. If you also pay into ${gl('npf')}, the model splits the cap pro-rata between the two.`,
      },
    },
    {
      key: 'deposits',
      name: 'Bank deposits',
      shortName: 'Deposits',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 1_500,
      defaultReturnRate: 0.12,
      defaultFees: 0,
      defaultTaxRate: 0.23,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: '18% PIT + 5% military tax on interest',
      info: {
        title: 'Bank deposits',
        body: `Standard UAH or hard-currency deposits at a licensed Ukrainian bank. Deposits up to <strong>600 000 ₴</strong> are protected by the Deposit Guarantee Fund (DGF). Interest is taxed at <strong>23%</strong> (18% ${gl('pit')} + 5% ${gl('militaryTax')}), withheld automatically by the bank.`,
        link: 'https://www.fg.gov.ua/zakhist-prav-vkladnikiv',
        linkText: 'DGF: depositor protection',
      },
      infoReturnRate: {
        title: 'Bank deposits — expected return',
        body: 'UAH deposit rates follow the NBU policy rate: <strong>10–17%</strong> nominal in recent years. USD/EUR deposits at Ukrainian banks pay <strong>0.5–3%</strong>. Real returns are typically negative once inflation is taken into account.',
      },
      infoWithdrawTax: {
        title: 'Bank deposits — withdrawal tax',
        body: `<strong>23%</strong> on interest (18% ${gl('pit')} + 5% ${gl('militaryTax')}), withheld by the bank. The principal is never taxed.`,
      },
    },
    {
      key: 'crypto',
      name: 'Cryptocurrency',
      shortName: 'Crypto',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 500,
      defaultReturnRate: 0.1,
      defaultFees: 0,
      defaultTaxRate: 0.23,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: '18% PIT + 5% military tax on gains (proposed regime)',
      info: {
        title: 'Cryptocurrency',
        body: `Crypto holdings are widely used in Ukraine for cross-border savings. The 2022 "On Virtual Assets" law set the legal framework but the tax regime is still being finalised — current draft proposals tax realised gains at the <strong>standard 18% ${gl('pit')} + 5% ${gl('militaryTax')} = 23%</strong>. Treat numbers here as a placeholder; verify before relying on them.`,
      },
      infoReturnRate: {
        title: 'Crypto — expected return',
        body: 'No meaningful long-run "expected return" — historical realised returns have been very high but with drawdowns of 70–80%. Size positions for total loss.',
      },
      infoWithdrawTax: {
        title: 'Crypto — withdrawal tax',
        body: 'Most likely <strong>23%</strong> on realised gains once the regime is finalised. Until then, declared as ordinary "other income".',
      },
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
