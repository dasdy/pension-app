import { gl } from '../glossary'
import { bracketRate, bracketTax, type TaxBracket } from '../tax'
import type { AppState } from '../types'
import type { CountryProfile, TaxDeductionPoolCapCtx } from './types'

// Simplified Canadian payroll → net (Ontario resident, single, no dependants).
// 2024 stylised:
//   - CPP: 5.95% on pensionable earnings between $3 500 and $68 500/yr,
//     plus CPP2 (4% on $68 500–$73 200) — CPP2 not modelled.
//   - EI: 1.66% on first $63 200/yr (≈ $5 267/mo).
//   - Federal income tax (2024 brackets, monthly):
//       15% to $55 867/yr, 20.5% to $111 733, 26% to $173 205,
//       29% to $246 752, 33% above.
//   - Ontario income tax (2024 brackets, monthly):
//       5.05% to $51 446/yr, 9.15% to $102 894, 11.16% to $150 000,
//       12.16% to $220 000, 13.16% above.
//   - Federal basic personal amount $15 705/yr ≈ $1 308/mo (modelled
//     as a flat 15% credit on that amount).
//   - Ontario basic personal amount $12 399/yr ≈ $1 033/mo (5.05% credit).
//   - Ontario surtax (20%/36% on Ontario tax over $5 554 / $7 108) and
//     Ontario Health Premium not modelled.
// Numbers tuned for UI defaults — not statutory-complete.
const CPP_RATE = 0.0595
const CPP_BASIC_EXEMPTION_MONTHLY = 3_500 / 12
const CPP_CAP_MONTHLY = 68_500 / 12
const EI_RATE = 0.0166
const EI_CAP_MONTHLY = 63_200 / 12
const FED_BPA_ANNUAL = 15_705
const FED_BPA_CREDIT_MONTHLY = (FED_BPA_ANNUAL / 12) * 0.15
const ON_BPA_ANNUAL = 12_399
const ON_BPA_CREDIT_MONTHLY = (ON_BPA_ANNUAL / 12) * 0.0505

const FED_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 55_867 / 12, rate: 0.15 },
  { ceiling: 111_733 / 12, rate: 0.205 },
  { ceiling: 173_205 / 12, rate: 0.26 },
  { ceiling: 246_752 / 12, rate: 0.29 },
  { ceiling: Infinity, rate: 0.33 },
]
const ON_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 51_446 / 12, rate: 0.0505 },
  { ceiling: 102_894 / 12, rate: 0.0915 },
  { ceiling: 150_000 / 12, rate: 0.1116 },
  { ceiling: 220_000 / 12, rate: 0.1216 },
  { ceiling: Infinity, rate: 0.1316 },
]

// Annual ordinary-income schedule for tax-deferred (RRSP) withdrawals: the federal
// basic personal amount modelled as a 0%-rate first band, then the 2024 federal
// brackets shifted up by the BPA so the schedule reads on *gross* annual income.
// Provincial (Ontario) tax is excluded from the retirement schedule for simplicity,
// matching the US federal-only treatment — documented in AssumptionsView. Thresholds
// are inflation-indexed by the engine.
export const CA_RETIREMENT_TAX_BRACKETS: readonly TaxBracket[] = [
  { ceiling: FED_BPA_ANNUAL, rate: 0 },
  { ceiling: FED_BPA_ANNUAL + 55_867, rate: 0.15 },
  { ceiling: FED_BPA_ANNUAL + 111_733, rate: 0.205 },
  { ceiling: FED_BPA_ANNUAL + 173_205, rate: 0.26 },
  { ceiling: FED_BPA_ANNUAL + 246_752, rate: 0.29 },
  { ceiling: Infinity, rate: 0.33 },
]

function netSalaryCa(gross: number): number {
  if (gross <= 0) return 0
  const cppBase = Math.max(0, Math.min(gross, CPP_CAP_MONTHLY) - CPP_BASIC_EXEMPTION_MONTHLY)
  const cpp = cppBase * CPP_RATE
  const ei = Math.min(gross, EI_CAP_MONTHLY) * EI_RATE
  const fedTax = Math.max(0, bracketTax(gross, FED_BRACKETS) - FED_BPA_CREDIT_MONTHLY)
  const onTax = Math.max(0, bracketTax(gross, ON_BRACKETS) - ON_BPA_CREDIT_MONTHLY)
  return Math.max(0, gross - cpp - ei - fedTax - onTax)
}

// Stylised self-employed (unincorporated sole prop). Treats the salary input
// as monthly net business income (revenue minus expenses).
//   - CPP both halves (11.9%) on pensionable earnings ($3 500–$68 500/yr);
//     half (5.95% portion) is deductible from federal/Ontario taxable income.
//   - No EI by default (self-employed must explicitly opt in — not modelled).
//   - Federal & Ontario income tax brackets then apply, with the basic personal
//     amount credit unchanged.
// CPP2 (4% on $68 500–$73 200) is not modelled.
const CPP_SE_RATE = CPP_RATE * 2 // 11.9% — both halves

function netSelfEmployedCa(gross: number): number {
  if (gross <= 0) return 0
  const cppBase = Math.max(0, Math.min(gross, CPP_CAP_MONTHLY) - CPP_BASIC_EXEMPTION_MONTHLY)
  const cppTotal = cppBase * CPP_SE_RATE
  const cppDeductible = cppTotal / 2 // employer-equivalent half is deductible
  const taxable = Math.max(0, gross - cppDeductible)
  const fedTax = Math.max(0, bracketTax(taxable, FED_BRACKETS) - FED_BPA_CREDIT_MONTHLY)
  const onTax = Math.max(0, bracketTax(taxable, ON_BRACKETS) - ON_BPA_CREDIT_MONTHLY)
  return Math.max(0, gross - cppTotal - fedTax - onTax)
}

/**
 * Marginal income-tax rate on the next $ of deductible RRSP contribution —
 * combined federal + Ontario at the user's current monthly gross.
 */
export function pitMarginalRateCa(grossMonthly: number): number {
  return bracketRate(grossMonthly, FED_BRACKETS) + bracketRate(grossMonthly, ON_BRACKETS)
}

function pitMarginalForState(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateCa(grossMonthly)
}

// RRSP deduction limit: 18% of prior-year earned income, capped at $31 560/yr
// (2024); the cap is inflation-indexed (the YMPE-based formula updates yearly).
// This is the standard "new RRSP room" formula; carry-forward unused room is
// not modelled.
const RRSP_RATE_OF_INCOME = 0.18
const RRSP_ANNUAL_CAP = 31_560

export function rrspRoomAnnual(ctx: TaxDeductionPoolCapCtx): number {
  const grossAnnual = Math.max(0, ctx.grossMonthly) * 12
  const base = grossAnnual * RRSP_RATE_OF_INCOME
  const cap = RRSP_ANNUAL_CAP * ctx.capScale
  return Math.min(cap, base)
}

export const ca: CountryProfile = {
  id: 'ca',
  name: 'Canada',
  flag: '🇨🇦',
  currency: {
    code: 'CAD',
    symbol: '$',
    symbolPosition: 'prefix',
    locale: 'en-CA',
  },
  demographics: { currentAge: 25, retireAge: 65, lifeExpectancy: 82 },
  // Macro defaults: StatCan average weekly earnings Sep 2024; CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 5_550,
    necessaryExpensesMonthly: 2_200,
    statePensionMonthly: 1_800,
  },
  inflationAnnual: 0.022,
  inflationVolatility: { sigma: 0.013, persistence: 0.5 },
  retirementReturnAnnual: 0.03,
  retirementTaxBrackets: CA_RETIREMENT_TAX_BRACKETS,
  netSalary: netSalaryCa,
  payrollBreakdownNote: `${gl('cpp')} 5.95% · ${gl('ei')} 1.66% · federal 15–33% · Ontario 5.05–13.16% · ${gl('basicPersonalAmount', 'basic personal amount')} credited`,
  subnationalNote:
    'Provincial tax is modelled as Ontario even though the default salary and CPI figures are national. A lower-tax province (e.g. Alberta) would keep more net pay; Quebec and the Atlantic provinces slightly less.',
  contractor: {
    checkboxLabel: 'Working as self-employed (sole proprietor)',
    modes: [
      {
        key: 'self-employed',
        label: 'Self-employed — CPP both halves + federal + Ontario',
        netSalary: netSelfEmployedCa,
        breakdownNote: `${gl('cppSelfEmployed')} 11.9% (on $3 500–$68 500/yr) · federal 15–33% · Ontario 5.05–13.16% · ½ CPP deductible · no ${gl('ei')} (opt-in)`,
      },
    ],
  },
  statePensionLabel: 'CPP + OAS',
  statePensionProvider: 'Service Canada',
  statePensionProviderGloss: 'serviceCanada',
  livingStandardsMonthly: { modest: 2_200, middle: 4_150, comfortable: 5_600, ceiling: 7_700 },
  products: [
    {
      key: 'rrsp',
      name: 'RRSP',
      nameGloss: 'rrsp',
      shortName: 'RRSP',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 400,
      defaultReturnRate: 0.06,
      defaultFees: 0.004,
      defaultTaxRate: 0.25,
      defaultAllocationShare: 0.25,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'Pre-tax; 18% of earned income (cap $31 560/yr)',
      info: {
        title: 'RRSP — Registered Retirement Savings Plan',
        body: `Tax-deferred ${gl('rrsp')} account. Contributions are <strong>${gl('taxDeduction', 'deductible from taxable income')}</strong>; growth is tax-free inside the plan; withdrawals taxed as ordinary income. 2024 limit is <strong>18% of last year's earned income</strong>, capped at $31 560/yr (plus carry-forward room — not modelled here). Must be converted to a ${gl('rrif')} by age 71.`,
        link: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans.html',
        linkText: 'CRA: RRSPs',
      },
      infoWithdrawTax: {
        title: 'RRSP — withdrawal tax',
        body: 'Withdrawals taxed as ordinary income (federal + provincial). Blended assumption <strong>25%</strong> (typical mid-bracket retiree); higher if you draw large amounts in one year.',
      },
      infoContributionBenefits: {
        title: 'RRSP — deduction room & tax refund',
        body: 'The model computes annual room as <strong>18% of gross salary</strong>, capped at <strong>$31 560/yr</strong> (inflation-linked). Your contribution is deductible up to that room; the estimated federal + Ontario refund is reinvested into the RRSP pot. Carry-forward of unused room is not modelled — if you have a large accumulated room, you can deduct more in any single year than the formula shows.',
      },
    },
    {
      key: 'tfsa',
      name: 'TFSA',
      nameGloss: 'tfsa',
      shortName: 'TFSA',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 300,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'After-tax; tax-free growth & withdrawals',
      info: {
        title: 'TFSA — Tax-Free Savings Account',
        body: `After-tax ${gl('tfsa')} savings/investing account. Contributions are <strong>not deductible</strong> but growth and withdrawals are <strong>completely tax-free</strong>. 2024 annual room <strong>$7 000</strong>; cumulative room since 2009 is ~$95 000 for those eligible from the start. Withdrawals create new room the following year.`,
        link: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/tax-free-savings-account.html',
        linkText: 'CRA: TFSA',
      },
      infoWithdrawTax: {
        title: 'TFSA — withdrawal tax',
        body: '<strong>0%</strong> on all withdrawals — capital, growth, and dividends. No age restriction, no penalty.',
      },
    },
    {
      key: 'workplace',
      name: 'Workplace pension',
      shortName: 'Workplace',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 250,
      defaultReturnRate: 0.05,
      defaultFees: 0.005,
      defaultTaxRate: 0.25,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: 'DC plan / group RRSP · employer match (5% of gross, cap $250/mo)',
      info: {
        title: 'Workplace pension (DC plan / group RRSP)',
        body: `Employer-sponsored retirement plan: ${gl('dcPlan')} or ${gl('groupRrsp')}. Employer typically matches a portion of your contribution — modelled here as <strong>5% of gross</strong> capped at <strong>$250/mo</strong> (toggle on the row). Money is locked in until retirement (DC pensions) or treated like personal ${gl('rrsp')} (group RRSP). Withdrawals taxed as ordinary income.`,
      },
      infoWithdrawTax: {
        title: 'Workplace pension — withdrawal tax',
        body: 'Same treatment as RRSP — taxed as ordinary income on withdrawal. Blended assumption <strong>25%</strong>.',
      },
      infoContributionBenefits: {
        title: 'Workplace pension — employer match',
        body: `Modelled as <strong>5% of gross salary</strong>, capped at <strong>$250/mo</strong>, on by default. In reality the ${gl('employerMatch', 'employer match')} reduces your ${gl('rrsp')} room via the ${gl('pensionAdjustment')} — this is not modelled, so for high earners filling both the workplace plan and the RRSP, the deductible amount shown is slightly optimistic.`,
      },
    },
    {
      key: 'brokerage',
      name: 'Non-registered brokerage',
      shortName: 'Brokerage',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultFees: 0.002,
      defaultTaxRate: 0.13,
      defaultAllocationShare: 0.25,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: '50% of capital gains taxable at marginal rate',
      info: {
        title: 'Non-registered brokerage account',
        body: `Self-directed account outside ${gl('rrsp')}/${gl('tfsa')} (Questrade, Wealthsimple, IBKR, big-bank brokers). No contribution ${gl('cap')}, no withdrawal age. Realised capital gains are subject to the <strong>${gl('capitalGainsInclusion')}</strong> at your marginal ${gl('pit', 'income tax')} rate. Eligible Canadian dividends benefit from the ${gl('dividendTaxCredit')}; foreign dividends taxed as ordinary income.`,
      },
      infoReturnRate: {
        title: 'Brokerage — expected annual return',
        body: 'Global equity index funds historically deliver <strong>7–10% nominal</strong> (~5–7% real) over the long run. Year-to-year swings of ±15–25% are normal.',
      },
      infoWithdrawTax: {
        title: 'Brokerage — capital-gains tax',
        body: `Capital gains: <strong>${gl('capitalGainsInclusion')}</strong> at your marginal rate (federal + provincial). At a 26%+13% combined marginal rate, effective drag is ~<strong>19.5%</strong> of the realised gain; blended assumption here <strong>13%</strong> for a mid-bracket retiree. (Federal proposal to raise inclusion rate to 66.67% above $250 000 of gains is not modelled.)`,
      },
    },
    {
      key: 'hisa',
      name: 'HISA / GICs',
      shortName: 'HISA',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: 'Interest taxed at full marginal rate',
      info: {
        title: 'High-interest savings & GICs',
        body: `${gl('cdic')}-insured savings accounts and ${gl('gic', 'GICs')}, covered up to <strong>$100 000</strong> per deposit type per bank. ${gl('hisa')} rates track the Bank of Canada overnight rate; ${gl('gic', 'GICs')} lock a rate for 30 days–5 years. Useful for the emergency buffer; rarely beats inflation over decades.`,
      },
      infoReturnRate: {
        title: 'HISA / GICs — expected return',
        body: `${gl('hisa')}: <strong>2–5%</strong> in recent years. ${gl('gic', 'GICs')} add a small term premium; locked-in GICs pay more than ones you can cash out early.`,
      },
      infoWithdrawTax: {
        title: 'HISA / GICs — withdrawal tax',
        body: 'Interest taxed at your <strong>full marginal rate</strong> (federal + provincial). Blended assumption <strong>30%</strong> for a mid-bracket retiree.',
      },
    },
    {
      key: 'bonds',
      name: 'Government bonds',
      shortName: 'Bonds',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.035,
      defaultFees: 0,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: 'Federal / provincial bonds; interest fully taxable',
      info: {
        title: 'Government bonds',
        body: 'Canadian federal (Government of Canada bonds, treasury bills) and provincial bonds. Buy via a broker or held inside fixed-income ETFs. Investment-grade CAD exposure; provincial bonds offer a small spread over GoC.',
      },
      infoReturnRate: {
        title: 'Government bonds — expected return',
        body: '10-year GoC yields track Bank of Canada policy: <strong>3–4%</strong> in recent years. Shorter T-bills move with the overnight rate.',
      },
      infoWithdrawTax: {
        title: 'Government bonds — withdrawal tax',
        body: 'Coupon interest taxed as <strong>ordinary income</strong> at your marginal rate. Capital gains on secondary-market sales are 50% taxable. Blended assumption <strong>30%</strong>.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForState,
    taxDeductionPools: [
      {
        id: 'ca-rrsp',
        annualCap: rrspRoomAnnual,
        eligibleKeys: ['rrsp'],
        allocation: 'proRata',
      },
    ],
    employerMatches: [
      {
        productKey: 'workplace',
        defaultMatchRate: 0.05,
        maxMonthly: 250,
        enabledByDefault: true,
      },
    ],
  },
}
