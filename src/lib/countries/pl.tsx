import type { ReactNode } from 'react'
import { GlossaryLink } from '../../components/GlossaryLink'
import { gl } from '../glossary'
import type { AppState } from '../types'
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

function pitMarginalForStatePl(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRatePl(grossMonthly)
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
  capLabel: string
}

function ryczaltHealthBandFor(grossMonthly: number): RyczaltBandInfo {
  const yearly = Math.max(0, grossMonthly) * 12
  if (yearly <= PL_RYCZALT_BAND_1_YEARLY_CAP)
    return { band: 1, flat: PL_RYCZALT_HEALTH_BAND_1_MONTHLY, capLabel: '60k zł/yr' }
  if (yearly <= PL_RYCZALT_BAND_2_YEARLY_CAP)
    return { band: 2, flat: PL_RYCZALT_HEALTH_BAND_2_MONTHLY, capLabel: '300k zł/yr' }
  return { band: 3, flat: PL_RYCZALT_HEALTH_BAND_3_MONTHLY, capLabel: '>300k zł/yr' }
}

function netJdgRyczalt(gross: number): number {
  if (gross <= 0) return 0
  const pit = gross * PL_RYCZALT_RATE
  const health = ryczaltHealthBandFor(gross).flat
  return Math.max(0, gross - pit - PL_JDG_ZUS_MONTHLY - health)
}

function ryczaltBreakdownNote(grossMonthly: number): ReactNode {
  const info = ryczaltHealthBandFor(grossMonthly)
  return (
    <>
      <GlossaryLink term="ryczalt" /> 12% · health band {info.band} (revenue {info.capLabel}) · ~
      {info.flat.toLocaleString('pl-PL')} zł/mo
    </>
  )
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
  name: 'Poland',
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
  payrollBreakdownNote: (
    <>
      <GlossaryLink term="zus" /> 13.71% · <GlossaryLink term="nfz" /> 9% ·{' '}
      <GlossaryLink term="pit" /> 12%/32% · <GlossaryLink term="kwotaWolna" /> 30 000 zł/yr
    </>
  ),
  contractor: {
    checkboxLabel: (
      <>
        Working as <GlossaryLink term="jdg">JDG</GlossaryLink> (jednoosobowa działalność)
      </>
    ),
    modes: [
      {
        key: 'ryczalt-12',
        label: (
          <>
            <GlossaryLink term="jdg">JDG</GlossaryLink> — ryczałt 12% (IT, auto-banded health)
          </>
        ),
        netSalary: netJdgRyczalt,
        breakdownNote: ryczaltBreakdownNote,
      },
      {
        key: 'liniowy-19',
        label: (
          <>
            <GlossaryLink term="jdg">JDG</GlossaryLink> — podatek liniowy (19% on profit)
          </>
        ),
        netSalary: netJdgLiniowy,
        breakdownNote: (
          <>
            <GlossaryLink term="liniowy">liniowy 19%</GlossaryLink> on profit ·{' '}
            <GlossaryLink term="zus" /> ~1 600 zł/mo · health 4.9% of profit (min 314 zł)
          </>
        ),
      },
      {
        key: 'skala-12-32',
        label: (
          <>
            <GlossaryLink term="jdg">JDG</GlossaryLink> — zasady ogólne (12% / 32% scale)
          </>
        ),
        netSalary: netJdgSkala,
        breakdownNote: (
          <>
            <GlossaryLink term="skalaPodatkowa">scale 12% / 32%</GlossaryLink> on profit ·{' '}
            <GlossaryLink term="zus" /> ~1 600 zł/mo · health 9% of profit (min 314 zł)
          </>
        ),
      },
    ],
  },
  statePensionLabel: 'Emerytura',
  statePensionProvider: 'ZUS',
  livingStandardsMonthly: { modest: 3_500, middle: 5_900, comfortable: 8_000, ceiling: 11_000 },
  products: [
    {
      key: 'ppk',
      name: 'PPK (workplace)',
      shortName: 'PPK',
      accent: '#c8553d',
      taxCategory: 'taxFree',
      defaultMonthly: 170,
      defaultReturnRate: 0.05,
      defaultFees: 0.005, // PPK fund fees statutorily capped near 0.5%
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: 'Employer 1.5% + state bonus (250 zł welcome + 240 zł/yr)',
      info: {
        title: 'PPK — Pracownicze Plany Kapitałowe',
        body: `Workplace capital plan (${gl('ppk')}), auto-enrolled. Employee pays <strong>2%</strong> of gross (can drop to 0.5% or raise to 4%), employer adds <strong>1.5%</strong> (can raise to 4%), state adds a <strong>250 PLN welcome bonus + 240 PLN/yr ${gl('stateBonus', 'state top-up')}</strong>. Locked until age 60; can withdraw earlier with penalties. After 60: <strong>25% lump-sum tax-free</strong>, remaining 75% paid out over ≥10 years tax-free.`,
        link: 'https://www.mojeppk.pl/',
        linkText: 'MojePPK',
      },
      infoWithdrawTax: {
        title: 'PPK — withdrawal tax',
        body: `<strong>0%</strong> on qualifying withdrawals after age 60 (25% lump sum + 75% paid out over ≥120 monthly instalments). Earlier withdrawals lose the ${gl('stateBonus', 'state bonus')} and pay 19% ${gl('belka')} on gains.`,
      },
      infoContributionBenefits: {
        title: 'PPK — state top-up & employer match',
        body: `State adds a flat <strong>240 zł/yr</strong> annual ${gl('stateBonus', 'top-up')} (paid as long as you contribute at least 6× the statutory minimum during the year). The 250 zł welcome bonus is one-off and not modelled. <strong>${gl('employerMatch', 'Employer match')}</strong> is 1.5% of gross by default (employer can raise it to 4%); off by default — toggle on if your employer participates.`,
      },
    },
    {
      key: 'ike',
      name: 'IKE',
      shortName: 'IKE',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 250,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'Tax-free at 60 if held 5+ years; 23 472 zł/yr (2024)',
      info: {
        title: 'IKE — Indywidualne Konto Emerytalne',
        body: `Individual retirement account (${gl('ike')}). Contributions <strong>not ${gl('taxDeduction', 'deductible')}</strong>, but qualifying withdrawals are <strong>completely free of ${gl('belka')} tax</strong>. 2024 limit <strong>23 472 PLN/yr</strong> (3× average wage forecast). To qualify: age 60+ (or 55+ if retired) <strong>and</strong> contributed in at least 5 calendar years.`,
      },
      infoWithdrawTax: {
        title: 'IKE — withdrawal tax',
        body: `<strong>0%</strong> on qualifying withdrawals. Early withdrawals taxed at the standard 19% ${gl('belka')} on gains.`,
      },
    },
    {
      key: 'ikze',
      name: 'IKZE',
      shortName: 'IKZE',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 180,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.1,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'PIT-deductible; 9 388.80 zł/yr (2024); 10% flat at 65',
      info: {
        title: 'IKZE — Indywidualne Konto Zabezpieczenia Emerytalnego',
        body: `Individual pension-protection account (${gl('ikze')}). Contributions are <strong>${gl('taxDeduction', 'deductible')} from ${gl('pit')} taxable income</strong> (immediate tax saving at 12% or 32%). 2024 limit <strong>9 388.80 PLN/yr</strong> (employees) or 14 083.20 PLN/yr (self-employed). Withdrawals from age 65 are taxed at a <strong>flat 10% ${gl('pit')}</strong> — much lower than the marginal rate at retirement.`,
      },
      infoWithdrawTax: {
        title: 'IKZE — withdrawal tax',
        body: `<strong>10% flat ${gl('pit')}</strong> on the gross withdrawal at age 65+. No ${gl('belka')} tax on gains.`,
      },
      infoContributionBenefits: {
        title: 'IKZE — PIT deduction',
        body: `Contributions are ${gl('taxDeduction', 'deducted')} from your ${gl('pit')} taxable income up to <strong>10 407 zł/yr</strong> (employees; self-employed cap is higher but not modelled separately here). The refund is computed at your marginal rate (12% or 32%) and reinvested into the pot in the same year — slightly optimistic compared to spending the refund.`,
      },
    },
    {
      key: 'brokerage',
      name: 'Brokerage (akcje / ETF)',
      shortName: 'Brokerage',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 300,
      defaultReturnRate: 0.07,
      defaultFees: 0.002,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: '19% Belka on realised gains',
      info: {
        title: 'Brokerage (akcje / ETF)',
        body: `Self-directed account at a Polish broker (mBank, BM Pekao, XTB) or EU broker (Trade Republic, IBKR). Realised gains and dividends taxed at <strong>19% (${gl('belka')})</strong>, reported annually on ${gl('pit38')}. No contribution ${gl('cap')}, no withdrawal age.`,
      },
      infoReturnRate: {
        title: 'Brokerage — expected annual return',
        body: 'Global equity index funds historically deliver <strong>6–9% nominal</strong> (~4–6% real) in PLN over the long run. WIG (Polish equities) carries higher volatility than developed markets.',
      },
      infoWithdrawTax: {
        title: 'Brokerage — Belka tax',
        body: `<strong>19%</strong> ${gl('belka')} on realised capital gains and dividends. Losses can offset gains within the same year and carry forward for 5 years. No tax-loss harvesting wrappers — keep contemporaneous records.`,
      },
    },
    {
      key: 'lokaty',
      name: 'Lokaty (deposits)',
      shortName: 'Lokaty',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 150,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: '19% Belka on interest',
      info: {
        title: 'Lokaty bankowe (bank deposits)',
        body: `Savings accounts and term deposits at a Polish bank, covered by the <strong>${gl('bfg')}</strong> up to €100 000 per institution. Easy access and capital-safe. Interest withheld at source by the bank.`,
      },
      infoReturnRate: {
        title: 'Lokaty — expected return',
        body: 'Polish deposit rates track the NBP reference rate: <strong>3–7%</strong> in recent years. Promotional offers for new money can be higher; standard rates well below inflation over long horizons.',
      },
      infoWithdrawTax: {
        title: 'Lokaty — Belka tax',
        body: `<strong>19%</strong> ${gl('belka')} on interest, withheld automatically by the bank. Principal is never taxed.`,
      },
    },
    {
      key: 'obligacje',
      name: 'Obligacje skarbowe',
      shortName: 'Obligacje',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultFees: 0,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: 'Retail treasuries: TOS, ROR, COI, EDO, ROS, ROD',
      info: {
        title: 'Obligacje skarbowe (Polish retail treasuries)',
        body: 'State-issued retail bonds sold via PKO BP and Bank Pekao. Popular series: <strong>3M (TOS)</strong>, <strong>1Y (ROR)</strong>, <strong>4Y inflation-indexed (COI)</strong>, <strong>10Y inflation-indexed (EDO)</strong>, plus 6Y/12Y "family" bonds (ROS/ROD) for 800+ programme recipients. Inflation-indexed series offer real-rate protection over multi-year horizons.',
        link: 'https://www.obligacjeskarbowe.pl/',
        linkText: 'obligacjeskarbowe.pl',
      },
      infoReturnRate: {
        title: 'Obligacje — expected return',
        body: 'Recent issuances: TOS <strong>~3%</strong>, ROR <strong>~4.5%</strong>, COI/EDO inflation + <strong>1.0–2.0%</strong> margin. Inflation-indexed bonds beat short-term deposits during high-inflation periods.',
      },
      infoWithdrawTax: {
        title: 'Obligacje — Belka tax',
        body: `<strong>19%</strong> ${gl('belka')} on coupon interest, withheld at payment. Can be held inside an <strong>${gl('ike')}/${gl('ikze')}</strong> wrapper to avoid ${gl('belka')} entirely.`,
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForStatePl,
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
