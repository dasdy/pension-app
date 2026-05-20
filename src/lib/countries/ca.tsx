import { GlossaryLink } from '../../components/GlossaryLink'
import type { CountryProfile } from './types'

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
const FED_BPA_CREDIT_MONTHLY = (15_705 / 12) * 0.15
const ON_BPA_CREDIT_MONTHLY = (12_399 / 12) * 0.0505

const FED_BRACKETS: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 55_867 / 12, rate: 0.15 },
  { ceiling: 111_733 / 12, rate: 0.205 },
  { ceiling: 173_205 / 12, rate: 0.26 },
  { ceiling: 246_752 / 12, rate: 0.29 },
  { ceiling: Infinity, rate: 0.33 },
]
const ON_BRACKETS: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 51_446 / 12, rate: 0.0505 },
  { ceiling: 102_894 / 12, rate: 0.0915 },
  { ceiling: 150_000 / 12, rate: 0.1116 },
  { ceiling: 220_000 / 12, rate: 0.1216 },
  { ceiling: Infinity, rate: 0.1316 },
]

function bracketTax(
  taxable: number,
  brackets: readonly { ceiling: number; rate: number }[],
): number {
  let tax = 0
  let prevCeil = 0
  for (const { ceiling, rate } of brackets) {
    if (taxable <= prevCeil) break
    const band = Math.min(taxable, ceiling) - prevCeil
    tax += band * rate
    prevCeil = ceiling
  }
  return tax
}

function netSalaryCa(gross: number): number {
  if (gross <= 0) return 0
  const cppBase = Math.max(0, Math.min(gross, CPP_CAP_MONTHLY) - CPP_BASIC_EXEMPTION_MONTHLY)
  const cpp = cppBase * CPP_RATE
  const ei = Math.min(gross, EI_CAP_MONTHLY) * EI_RATE
  const fedTax = Math.max(0, bracketTax(gross, FED_BRACKETS) - FED_BPA_CREDIT_MONTHLY)
  const onTax = Math.max(0, bracketTax(gross, ON_BRACKETS) - ON_BPA_CREDIT_MONTHLY)
  return Math.max(0, gross - cpp - ei - fedTax - onTax)
}

/** Workplace pension / group RRSP: stylised employer match — 1:1 up to $250/mo. */
function employerMatchCa(monthly: number): number {
  return Math.min(250, monthly)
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
  netSalary: netSalaryCa,
  payrollBreakdownNote: (
    <>
      <GlossaryLink term="cpp" /> 5.95% · <GlossaryLink term="ei" /> 1.66% · federal 15–33% ·
      Ontario 5.05–13.16% · basic personal amounts credited
    </>
  ),
  statePensionLabel: 'CPP + OAS',
  statePensionProvider: 'Service Canada',
  livingStandardsMonthly: { modest: 2_200, middle: 4_150, comfortable: 5_600, ceiling: 7_700 },
  products: [
    {
      key: 'rrsp',
      name: 'RRSP',
      shortName: 'RRSP',
      accent: '#c8553d',
      defaultMonthly: 400,
      defaultReturnRate: 0.06,
      defaultTaxRate: 0.25,
      defaultAllocationShare: 0.25,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'Pre-tax; 18% of earned income (cap $31 560/yr)',
      info: {
        title: 'RRSP — Registered Retirement Savings Plan',
        body: "Tax-deferred retirement account. Contributions are <strong>deductible from taxable income</strong>; growth is tax-free inside the plan; withdrawals taxed as ordinary income. 2024 limit is <strong>18% of last year's earned income</strong>, capped at $31 560/yr (plus carry-forward room). Must be converted to a RRIF by age 71.",
        link: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/rrsps-related-plans.html',
        linkText: 'CRA: RRSPs',
      },
      infoWithdrawTax: {
        title: 'RRSP — withdrawal tax',
        body: 'Withdrawals taxed as ordinary income (federal + provincial). Blended assumption <strong>25%</strong> (typical mid-bracket retiree); higher if you draw large amounts in one year.',
      },
    },
    {
      key: 'tfsa',
      name: 'TFSA',
      shortName: 'TFSA',
      accent: '#6b8e4e',
      defaultMonthly: 300,
      defaultReturnRate: 0.06,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'After-tax; tax-free growth & withdrawals',
      info: {
        title: 'TFSA — Tax-Free Savings Account',
        body: 'After-tax savings/investing account. Contributions are <strong>not deductible</strong> but growth and withdrawals are <strong>completely tax-free</strong>. 2024 annual room <strong>$7 000</strong>; cumulative room since 2009 is ~$95 000 for those eligible from the start. Withdrawals create new room the following year.',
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
      defaultMonthly: 250,
      defaultReturnRate: 0.05,
      defaultTaxRate: 0.25,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: 'DC plan / group RRSP; modelled 1:1 match up to $250/mo',
      bonus: employerMatchCa,
      info: {
        title: 'Workplace pension (DC plan / group RRSP)',
        body: 'Employer-sponsored retirement plan: defined-contribution pension or group RRSP. Employer typically matches a portion of your contribution — modelled here as <strong>1:1 match capped at $250/mo</strong> for illustration. Money is locked in until retirement (DC pensions) or treated like personal RRSP (group RRSP). Withdrawals taxed as ordinary income.',
      },
      infoWithdrawTax: {
        title: 'Workplace pension — withdrawal tax',
        body: 'Same treatment as RRSP — taxed as ordinary income on withdrawal. Blended assumption <strong>25%</strong>.',
      },
    },
    {
      key: 'brokerage',
      name: 'Non-registered brokerage',
      shortName: 'Brokerage',
      accent: '#4a6b8a',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.13,
      defaultAllocationShare: 0.25,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: '50% of capital gains taxable at marginal rate',
      info: {
        title: 'Non-registered brokerage account',
        body: 'Self-directed account outside RRSP/TFSA (Questrade, Wealthsimple, IBKR, big-bank brokers). No contribution cap, no withdrawal age. Realised capital gains are <strong>50% taxable</strong> at your marginal rate. Eligible Canadian dividends benefit from the dividend tax credit; foreign dividends taxed as ordinary income.',
      },
      infoReturnRate: {
        title: 'Brokerage — expected annual return',
        body: 'Global equity index funds historically deliver <strong>7–10% nominal</strong> (~5–7% real) over the long run. Year-to-year swings of ±15–25% are normal.',
      },
      infoWithdrawTax: {
        title: 'Brokerage — capital-gains tax',
        body: 'Capital gains: <strong>50% of the gain is taxable</strong> at your marginal rate (federal + provincial). At a 26%+13% combined marginal rate, effective drag is ~<strong>19.5%</strong> of the realised gain; blended assumption here <strong>13%</strong> for a mid-bracket retiree. (Federal proposal to raise inclusion rate to 66.67% above $250 000 of gains is not modelled.)',
      },
    },
    {
      key: 'hisa',
      name: 'HISA / GICs',
      shortName: 'HISA',
      accent: '#6b7280',
      defaultMonthly: 100,
      defaultReturnRate: 0.04,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: 'Interest taxed at full marginal rate',
      info: {
        title: 'High-interest savings & GICs',
        body: 'CDIC-insured savings accounts and Guaranteed Investment Certificates, covered up to <strong>$100 000</strong> per account category per institution. HISA rates track the Bank of Canada overnight rate; GICs lock a rate for 30 days–5 years. Useful for the emergency buffer; rarely beats inflation over decades.',
      },
      infoReturnRate: {
        title: 'HISA / GICs — expected return',
        body: 'HISA: <strong>2–5%</strong> in recent years. GICs add a small term premium; non-redeemable GICs pay more than cashable.',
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
      defaultMonthly: 80,
      defaultReturnRate: 0.035,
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
}
