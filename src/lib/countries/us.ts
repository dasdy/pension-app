import { gl } from '../glossary'
import { bracketRate, bracketTax, type TaxBracket } from '../tax'
import type { AppState } from '../types'
import type { CountryProfile } from './types'

// Simplified US payroll → net (single filer, California resident). 2024 stylised:
//   - FICA: Social Security 6.2% on first $168 600/yr (≈ $14 050/mo);
//     Medicare 1.45% on all earnings (Additional Medicare 0.9% above
//     $200 000/yr is not modelled).
//   - Federal income tax (single, 2024 brackets, monthly ceilings):
//       10% to $11 600/yr, 12% to $47 150, 22% to $100 525,
//       24% to $191 950, 32% to $243 725, 35% to $609 350, 37% above.
//   - Standard deduction (single): $14 600/yr ≈ $1 217/mo.
//   - California state tax (single, 2024 stylised): 1% to $10 412,
//     2% to $24 684, 4% to $38 959, 6% to $54 081, 8% to $68 350,
//     9.3% to $349 137, 10.3% to $418 961, 11.3% to $698 271, 12.3% above.
//     Mental Health Services tax (+1% above $1M) not modelled.
//   - California standard deduction (single): $5 363/yr ≈ $447/mo.
// Numbers tuned for UI defaults — not statutory-complete.
const US_SS_RATE = 0.062
const US_SS_CAP_MONTHLY = 168_600 / 12
const US_MEDICARE_RATE = 0.0145
const US_FED_DEDUCTION_MONTHLY = 14_600 / 12
const US_FED_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 11_600 / 12, rate: 0.1 },
  { ceiling: 47_150 / 12, rate: 0.12 },
  { ceiling: 100_525 / 12, rate: 0.22 },
  { ceiling: 191_950 / 12, rate: 0.24 },
  { ceiling: 243_725 / 12, rate: 0.32 },
  { ceiling: 609_350 / 12, rate: 0.35 },
  { ceiling: Infinity, rate: 0.37 },
]
const CA_STATE_DEDUCTION_MONTHLY = 5_363 / 12
const CA_STATE_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 10_412 / 12, rate: 0.01 },
  { ceiling: 24_684 / 12, rate: 0.02 },
  { ceiling: 38_959 / 12, rate: 0.04 },
  { ceiling: 54_081 / 12, rate: 0.06 },
  { ceiling: 68_350 / 12, rate: 0.08 },
  { ceiling: 349_137 / 12, rate: 0.093 },
  { ceiling: 418_961 / 12, rate: 0.103 },
  { ceiling: 698_271 / 12, rate: 0.113 },
  { ceiling: Infinity, rate: 0.123 },
]

// Annual ordinary-income schedule for tax-deferred (401k / Traditional IRA)
// withdrawals: the federal standard deduction modelled as a 0%-rate first band,
// then the 2024 single-filer federal brackets shifted up by that deduction so
// the schedule reads on *gross* annual income. State income tax is excluded from
// the retirement schedule (states vary widely on pension treatment) — documented
// in AssumptionsView. Thresholds are inflation-indexed by the engine.
const US_FED_STD_DEDUCTION_ANNUAL = 14_600
export const US_RETIREMENT_TAX_BRACKETS: readonly TaxBracket[] = [
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL, rate: 0 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 11_600, rate: 0.1 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 47_150, rate: 0.12 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 100_525, rate: 0.22 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 191_950, rate: 0.24 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 243_725, rate: 0.32 },
  { ceiling: US_FED_STD_DEDUCTION_ANNUAL + 609_350, rate: 0.35 },
  { ceiling: Infinity, rate: 0.37 },
]

function netSalaryUs(gross: number): number {
  if (gross <= 0) return 0
  const ssWage = Math.min(gross, US_SS_CAP_MONTHLY)
  const fica = ssWage * US_SS_RATE + gross * US_MEDICARE_RATE
  const fedTaxable = Math.max(0, gross - US_FED_DEDUCTION_MONTHLY)
  const fedTax = bracketTax(fedTaxable, US_FED_BRACKETS)
  const caTaxable = Math.max(0, gross - CA_STATE_DEDUCTION_MONTHLY)
  const caTax = bracketTax(caTaxable, CA_STATE_BRACKETS)
  return Math.max(0, gross - fica - fedTax - caTax)
}

// Stylised Schedule C / 1099 sole proprietor. The salary input is treated as
// monthly net earnings from self-employment (revenue minus business expenses).
// Self-employment tax: 12.4% Social Security on 92.35% of net earnings up to
// the SS wage base + 2.9% Medicare uncapped (no Additional Medicare). Half of
// SE tax is deductible from federal taxable income (above-the-line). Federal
// and California brackets then apply normally, with the federal standard
// deduction; California taxes the full net earnings (no SE-tax deduction).
const SE_SS_RATE = 0.124
const SE_MEDICARE_RATE = 0.029
const SE_BASE_FRACTION = 0.9235

function selfEmploymentTax(grossMonthly: number): {
  total: number
  deductibleHalf: number
} {
  const seBase = Math.max(0, grossMonthly) * SE_BASE_FRACTION
  const ssBase = Math.min(seBase, US_SS_CAP_MONTHLY)
  const ss = ssBase * SE_SS_RATE
  const medicare = seBase * SE_MEDICARE_RATE
  const total = ss + medicare
  return { total, deductibleHalf: total / 2 }
}

function netSelfEmployedUs(gross: number): number {
  if (gross <= 0) return 0
  const { total: seTax, deductibleHalf } = selfEmploymentTax(gross)
  const fedTaxable = Math.max(0, gross - deductibleHalf - US_FED_DEDUCTION_MONTHLY)
  const fedTax = bracketTax(fedTaxable, US_FED_BRACKETS)
  const caTaxable = Math.max(0, gross - CA_STATE_DEDUCTION_MONTHLY)
  const caTax = bracketTax(caTaxable, CA_STATE_BRACKETS)
  return Math.max(0, gross - seTax - fedTax - caTax)
}

/**
 * Marginal federal income-tax rate on the next $ of deductible pension
 * contribution (used for 401(k) / Traditional IRA refund estimates). State tax
 * is excluded — Roth deductions don't get state relief, and traditional
 * deductions ride above-the-line federally only in this simplified model.
 */
export function pitMarginalRateUs(grossMonthly: number): number {
  if (grossMonthly <= US_FED_DEDUCTION_MONTHLY) return 0
  const fedTaxable = grossMonthly - US_FED_DEDUCTION_MONTHLY
  return bracketRate(fedTaxable, US_FED_BRACKETS)
}

function pitMarginalForState(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateUs(grossMonthly)
}

export const us: CountryProfile = {
  id: 'us',
  name: 'United States',
  flag: '🇺🇸',
  currency: {
    code: 'USD',
    symbol: '$',
    symbolPosition: 'prefix',
    locale: 'en-US',
  },
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 79 },
  // Macro defaults: BLS median weekly earnings 2024 (national); CPI 2024; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 5_020,
    necessaryExpensesMonthly: 2_800,
    statePensionMonthly: 1_900,
  },
  inflationAnnual: 0.029,
  inflationVolatility: { sigma: 0.015, persistence: 0.55 },
  retirementReturnAnnual: 0.03,
  retirementTaxBrackets: US_RETIREMENT_TAX_BRACKETS,
  netSalary: netSalaryUs,
  payrollBreakdownNote: `${gl('fica')} 7.65% · federal 10–37% · ${gl('caStateTax')} 1–12.3% · ${gl('standardDeduction', 'std. deduction')} $14 600/yr (fed) + $5 363/yr (CA)`,
  subnationalNote:
    'State tax is modelled as California even though the default salary and CPI figures are national. A no-income-tax state (e.g. Texas, Florida) would keep more net pay; another high-tax state slightly less.',
  contractor: {
    checkboxLabel: `Working as a sole proprietor (${gl('scheduleC', 'Schedule C')} / 1099)`,
    modes: [
      {
        key: 'schedule-c',
        label: 'Sole proprietor — SE tax + federal + CA',
        netSalary: netSelfEmployedUs,
        breakdownNote: `${gl('seTax')} 15.3% (on 92.35% of net earnings, ${gl('socialSecurity', 'SS')} capped at $168 600) · federal 10–37% · ${gl('caStateTax')} 1–12.3% · ½ SE tax deductible federally`,
      },
    ],
  },
  statePensionLabel: 'Social Security',
  statePensionLabelGloss: 'socialSecurity',
  statePensionProvider: 'SSA',
  statePensionProviderGloss: 'socialSecurity',
  livingStandardsMonthly: { modest: 2_800, middle: 3_900, comfortable: 5_300, ceiling: 7_200 },
  products: [
    {
      key: 'k401',
      name: '401(k)',
      nameGloss: 'k401',
      shortName: '401(k)',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 500,
      defaultReturnRate: 0.06,
      defaultFees: 0.005, // typical 401(k) plan admin + fund TER
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'Pre-tax; deductible up to $23 000/yr · employer match',
      info: {
        title: '401(k) — workplace retirement plan',
        body: `Employer-sponsored retirement plan (${gl('k401')}). Contributions are <strong>pre-tax</strong> (traditional ${gl('k401')}) and ${gl('taxDeduction', 'reduce current taxable income')} dollar-for-dollar. 2024 employee limit <strong>$23 000/yr</strong> ($30 500 if 50+). Many employers add an ${gl('employerMatch', 'employer match')} — modelled here as <strong>5% of gross</strong> capped at <strong>$1 500/mo</strong> (toggle on the row). Withdrawals after age 59½ taxed as ordinary income; 10% penalty for early withdrawals. ${gl('rmd', 'Required Minimum Distributions')} begin at age 73.`,
        link: 'https://www.irs.gov/retirement-plans/401k-plans',
        linkText: 'IRS: 401(k) plans',
      },
      infoWithdrawTax: {
        title: '401(k) — withdrawal tax',
        body: `Withdrawals taxed as ${gl('ordinaryIncome', 'ordinary income')} at your retirement marginal rate. Blended assumption <strong>22%</strong> (typical middle-bracket retiree). ${gl('rmd', 'Required Minimum Distributions')} begin at age 73.`,
      },
      infoContributionBenefits: {
        title: '401(k) — pre-tax deduction & employer match',
        body: `Pre-tax contributions are deducted up to the <strong>$23 000/yr</strong> 401(k) limit (inflation-linked); the refund is estimated at your federal marginal rate and reinvested in the pot. The ${gl('employerMatch', 'employer match')} adds <strong>5% of gross</strong> on top (cap $1 500/mo), enabled by default — adjust to your plan's actual formula.`,
      },
    },
    {
      key: 'traditionalira',
      name: 'Traditional IRA',
      nameGloss: 'tradIra',
      shortName: 'Trad. IRA',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'Pre-tax; federal deduction capped at $7 000/yr',
      info: {
        title: 'Traditional IRA',
        body: `Individual retirement account (${gl('tradIra')}) with <strong>pre-tax contributions</strong> (full deductibility phases out at higher incomes if you're covered by a workplace plan — not modelled). 2024 limit <strong>$7 000/yr</strong> ($8 000 if 50+), which in law is <strong>shared with ${gl('rothIra')}</strong> contributions. The model caps only this row's deduction at $7 000/yr and <strong>does not enforce the shared limit</strong> across both IRAs — split your total yourself. Withdrawals after 59½ taxed as ordinary income; 10% penalty before. ${gl('rmd', 'Required Minimum Distributions')} begin at age 73.`,
        link: 'https://www.irs.gov/retirement-plans/traditional-iras',
        linkText: 'IRS: Traditional IRA',
      },
      infoWithdrawTax: {
        title: 'Traditional IRA — withdrawal tax',
        body: `Withdrawals taxed as ${gl('ordinaryIncome', 'ordinary income')} at your retirement marginal rate. Blended assumption <strong>22%</strong>.`,
      },
      infoContributionBenefits: {
        title: 'Traditional IRA — federal deduction',
        body: `Contributions are deducted up to the <strong>$7 000/yr</strong> IRA limit (inflation-linked). The estimated federal refund is reinvested into the ${gl('tradIra')} pot. <strong>Note:</strong> the $7 000 cap is shared between ${gl('tradIra')} and ${gl('rothIra')} contributions in real life — split your total between the two products on the inputs panel.`,
      },
    },
    {
      key: 'rothira',
      name: 'Roth IRA',
      nameGloss: 'rothIra',
      shortName: 'Roth IRA',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 200,
      defaultReturnRate: 0.06,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'After-tax; tax-free withdrawals after 59½',
      info: {
        title: 'Roth IRA',
        body: `Individual retirement account (${gl('rothIra')}) with <strong>after-tax contributions</strong>. Qualified withdrawals (after age 59½ and 5-year hold) are <strong>completely tax-free</strong>, including gains. 2024 limit <strong>$7 000/yr</strong> ($8 000 if 50+), which in law is shared with ${gl('tradIra')}; contribution phase-out starts at $146 000 ${gl('magi')} (single). The model <strong>does not enforce the Roth contribution limit or the shared cap</strong> — keep your own total within $7 000/yr across both IRAs. No ${gl('rmd', 'Required Minimum Distributions')} in your lifetime.`,
        link: 'https://www.irs.gov/retirement-plans/roth-iras',
        linkText: 'IRS: Roth IRA',
      },
      infoWithdrawTax: {
        title: 'Roth IRA — withdrawal tax',
        body: '<strong>0%</strong> on qualified withdrawals. Contributions (basis) can be withdrawn anytime tax- and penalty-free. Earnings withdrawn before 59½ or before the 5-year mark are taxed plus a 10% penalty.',
      },
    },
    {
      key: 'brokerage',
      name: 'Taxable brokerage',
      shortName: 'Brokerage',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 300,
      defaultReturnRate: 0.07,
      defaultFees: 0.0015, // direct ETFs (VTI/VOO ≈ 0.03–0.20%); broker is free
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: '15% long-term capital gains (federal) + CA ordinary rate',
      info: {
        title: 'Taxable brokerage account',
        body: `Self-directed account at a US broker (Fidelity, Schwab, Vanguard, IBKR). No contribution cap, no withdrawal age, full flexibility. Realised gains and dividends taxed yearly. The most flexible long-term bucket alongside the ${gl('rothIra')}.`,
      },
      infoReturnRate: {
        title: 'Brokerage — expected annual return',
        body: 'US equity index funds historically deliver <strong>7–10% nominal</strong> (~5–7% real) over the long run. Year-to-year swings of ±15–25% are normal — the average only shows up over 15+ year horizons.',
      },
      infoWithdrawTax: {
        title: 'Brokerage — capital-gains tax',
        body: `Long-term gains (held 1+ year) taxed at <strong>0%/15%/20%</strong> federal ${gl('ltcg')} depending on income; short-term gains taxed as ordinary income. California taxes all gains as <strong>ordinary income</strong> (1–12.3%) — no preferential rate. Blended assumption <strong>15% federal ${gl('ltcg')}</strong>; adjust upward if you expect to be in the top bracket or include CA state on top.`,
      },
    },
    {
      key: 'hysa',
      name: 'HYSA / CDs',
      nameGloss: 'hysa',
      shortName: 'HYSA',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 150,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: `Interest taxed as ${gl('ordinaryIncome', 'ordinary income')}`,
      info: {
        title: 'High-yield savings & Certificates of Deposit',
        body: `${gl('fdic')}-insured ${gl('hysa')} accounts and ${gl('cd', 'CDs')}, covered up to <strong>$250 000</strong> per depositor per bank. ${gl('hysa')} rates track the Fed funds rate (recent <strong>4–5%</strong>); ${gl('cd', 'CDs')} lock a rate for 6mo–5yr. Useful for the emergency buffer and short-term goals; rarely beats inflation over decades.`,
      },
      infoReturnRate: {
        title: 'HYSA / CDs — expected return',
        body: 'HYSA rates: <strong>3–5%</strong> in recent years (tracks Fed funds). CDs add a small term premium. Both fall sharply when the Fed cuts.',
      },
      infoWithdrawTax: {
        title: 'HYSA / CDs — withdrawal tax',
        body: `Interest taxed as <strong>${gl('ordinaryIncome', 'ordinary income')}</strong> at your federal + state rate. Blended assumption <strong>22%</strong> (federal middle bracket); California adds 6–9% on top for most savers.`,
      },
    },
    {
      key: 'treasuries',
      name: 'Treasury bonds',
      shortName: 'Treasuries',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: 'Federal tax only; state-tax exempt',
      info: {
        title: 'US Treasury securities',
        body: `US ${gl('treasurySecurities')}: T-Bills (≤ 1yr, zero-coupon), T-Notes (2–10yr), T-Bonds (20–30yr), TIPS (inflation-indexed). Buy at <strong>TreasuryDirect.gov</strong> or via a broker. Considered the safest USD investment.`,
        link: 'https://www.treasurydirect.gov/',
        linkText: 'TreasuryDirect',
      },
      infoReturnRate: {
        title: 'Treasuries — expected return',
        body: '10-year Treasury yields track Fed expectations and term premium: <strong>3–5%</strong> in recent years. Shorter bills pay slightly more or less than long bonds depending on the curve.',
      },
      infoWithdrawTax: {
        title: 'Treasuries — withdrawal tax',
        body: 'Interest taxed at <strong>federal ordinary-income rates</strong> (assumed 22%) but <strong>exempt from state & local tax</strong> — meaningful in high-tax states like California. Capital gains on secondary-market sales taxed normally.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForState,
    taxDeductionPools: [
      {
        id: 'us-401k',
        annualCap: 23_000,
        eligibleKeys: ['k401'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
      {
        id: 'us-ira',
        annualCap: 7_000,
        eligibleKeys: ['traditionalira'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'k401',
        defaultMatchRate: 0.05,
        maxMonthly: 1_500,
        enabledByDefault: true,
      },
    ],
  },
}
