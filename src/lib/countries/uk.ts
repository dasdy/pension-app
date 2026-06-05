import { gl } from '../glossary'
import type { TaxBracket } from '../tax'
import type { AppState } from '../types'
import { brokerageProduct } from './_eu'
import type { CountryProfile } from './types'

// UK payroll → net (PAYE + NI). Covers all three income-tax bands plus the
// personal-allowance taper above £100k/yr. Not statutory-complete: ignores
// student loan, salary sacrifice, marriage allowance, Scottish bands.
// Personal allowance £12 570/yr; basic 20% up to £50 270; higher 40% to
// £125 140; additional 45% above. PA tapers £1 per £2 over £100 000/yr.
// NI: 8% between primary threshold (£12 570) and UEL (£50 270); 2% above.
const PA_MONTHLY = 1_047.5 // £12 570 / 12
const UEL_MONTHLY = 4_189 // £50 270 / 12
const ADDITIONAL_RATE_MONTHLY = 10_428.33 // £125 140 / 12
const PA_TAPER_START_MONTHLY = 8_333.33 // £100 000 / 12 — PA starts shrinking
const TAX_BASIC = 0.2
const TAX_HIGHER = 0.4
const TAX_ADDITIONAL = 0.45

// Annual ordinary-income schedule for tax-deferred (SIPP / workplace pension)
// withdrawals: personal allowance as a 0%-rate first band, then the three income-tax
// bands on total income. PA taper above £100k and NI (not levied on pensions) are
// omitted for the retirement schedule. Thresholds are inflation-indexed by the engine.
export const UK_RETIREMENT_TAX_BRACKETS: readonly TaxBracket[] = [
  { ceiling: 12_570, rate: 0 },
  { ceiling: 50_270, rate: TAX_BASIC },
  { ceiling: 125_140, rate: TAX_HIGHER },
  { ceiling: Infinity, rate: TAX_ADDITIONAL },
]
const NI_MAIN = 0.08
const NI_UPPER = 0.02
// Class 4 NI (sole-trader) replaces employee NI: 6% main band, 2% above UEL.
// Class 2 NI is largely waived from April 2024 for profits above the small-
// profits threshold, so it's omitted here.
const NI_CLASS4_MAIN = 0.06
const NI_CLASS4_UPPER = 0.02

/** Effective monthly personal allowance after the £100k/yr taper. */
function effectivePaMonthly(gross: number): number {
  if (gross <= PA_TAPER_START_MONTHLY) return PA_MONTHLY
  const taper = (gross - PA_TAPER_START_MONTHLY) * 0.5
  return Math.max(0, PA_MONTHLY - taper)
}

/** Progressive UK income tax across basic / higher / additional bands. */
function incomeTaxUk(gross: number, pa: number): number {
  if (gross <= pa) return 0
  let tax = 0
  const basicBand = Math.min(gross, UEL_MONTHLY) - pa
  if (basicBand > 0) tax += basicBand * TAX_BASIC
  if (gross > UEL_MONTHLY) {
    const higherBand = Math.min(gross, ADDITIONAL_RATE_MONTHLY) - UEL_MONTHLY
    tax += higherBand * TAX_HIGHER
    if (gross > ADDITIONAL_RATE_MONTHLY) {
      tax += (gross - ADDITIONAL_RATE_MONTHLY) * TAX_ADDITIONAL
    }
  }
  return tax
}

function netSalaryUk(gross: number): number {
  if (gross <= 0) return 0
  const pa = effectivePaMonthly(gross)
  const tax = incomeTaxUk(gross, pa)
  // NI uses the fixed £12 570 primary threshold regardless of the PA taper.
  let ni = 0
  if (gross > PA_MONTHLY) {
    const mainBand = Math.min(gross, UEL_MONTHLY) - PA_MONTHLY
    ni += mainBand * NI_MAIN
    if (gross > UEL_MONTHLY) ni += (gross - UEL_MONTHLY) * NI_UPPER
  }
  return Math.max(0, gross - tax - ni)
}

// Stylised sole-trader regime. Treats the salary input as monthly profit (no
// expense deduction — same simplification as the employee model treats gross).
// Same PA taper applies; Class 4 NI replaces employee NI at 6% / 2%.
function netSoleTrader(gross: number): number {
  if (gross <= 0) return 0
  const pa = effectivePaMonthly(gross)
  const tax = incomeTaxUk(gross, pa)
  let ni = 0
  if (gross > PA_MONTHLY) {
    const mainBand = Math.min(gross, UEL_MONTHLY) - PA_MONTHLY
    ni += mainBand * NI_CLASS4_MAIN
    if (gross > UEL_MONTHLY) ni += (gross - UEL_MONTHLY) * NI_CLASS4_UPPER
  }
  return Math.max(0, gross - tax - ni)
}

/**
 * Marginal income-tax rate on the next £ of deductible pension contribution.
 * Captures the "60% trap" between £100 000 and £125 140/yr where the personal
 * allowance taper doubles the effective rate. NI savings are out of scope
 * (assumes relief-at-source, not salary sacrifice).
 */
export function pitMarginalRateUk(grossMonthly: number): number {
  if (grossMonthly <= PA_MONTHLY) return 0
  if (grossMonthly <= UEL_MONTHLY) return TAX_BASIC
  if (grossMonthly <= PA_TAPER_START_MONTHLY) return TAX_HIGHER
  if (grossMonthly <= ADDITIONAL_RATE_MONTHLY) return 0.6 // 40% + £1-PA-lost per £2-earned
  return TAX_ADDITIONAL
}

function pitMarginalForState(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateUk(grossMonthly)
}

export const uk: CountryProfile = {
  id: 'uk',
  name: 'United Kingdom',
  flag: '🇬🇧',
  currency: {
    code: 'GBP',
    symbol: '£',
    symbolPosition: 'prefix',
    locale: 'en-GB',
  },
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 81 },
  // Macro defaults: ONS ASHE 2024 median FT gross; UK CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 3_120,
    necessaryExpensesMonthly: 1_500,
    statePensionMonthly: 950,
  },
  inflationAnnual: 0.028,
  inflationVolatility: { sigma: 0.018, persistence: 0.55 },
  retirementReturnAnnual: 0.03,
  retirementTaxBrackets: UK_RETIREMENT_TAX_BRACKETS,
  netSalary: netSalaryUk,
  payrollBreakdownNote: `${gl('pit', 'income tax')} 20%/40%/45% · ${gl('niUk')} 8%/2% · ${gl('personalAllowance', 'personal allowance')} £12 570/yr (tapered above £100k)`,
  contractor: {
    checkboxLabel: 'Working as a sole trader (self-employed)',
    modes: [
      {
        key: 'sole-trader',
        label: 'Sole trader — income tax + Class 4 NI',
        netSalary: netSoleTrader,
        breakdownNote: `${gl('pit', 'income tax')} 20%/40%/45% · ${gl('class4Ni', 'Class 4 NI')} 6%/2% · ${gl('personalAllowance', 'personal allowance')} £12 570/yr (tapered above £100k)`,
      },
    ],
  },
  statePensionLabel: 'State Pension',
  statePensionLabelGloss: 'statePensionUk',
  statePensionProvider: 'DWP',
  statePensionProviderGloss: 'dwp',
  livingStandardsMonthly: { modest: 1_500, middle: 2_500, comfortable: 3_400, ceiling: 4_600 },
  products: [
    {
      key: 'isa',
      name: 'Stocks & shares ISA',
      nameGloss: 'isa',
      shortName: 'ISA',
      accent: '#4a6b8a',
      taxCategory: 'taxFree',
      defaultMonthly: 300,
      defaultReturnRate: 0.06,
      defaultFees: 0.003, // wrapper-level platform fee + low-cost index fund
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: 'Tax-free wrapper, £20 000/yr limit',
      info: {
        title: 'Stocks & shares ISA',
        body: `Tax-free investment wrapper (${gl('isa')}). Up to <strong>£20 000/yr</strong> can be paid in across all your ISAs combined. Capital gains and dividends inside the ${gl('isa')} are <strong>not taxable</strong>. Most flexible long-term bucket — no minimum hold, no withdrawal age.`,
        link: 'https://www.gov.uk/individual-savings-accounts',
        linkText: 'gov.uk: ISAs',
      },
      infoReturnRate: {
        title: 'ISA — expected annual return',
        body: 'Driven by what you hold inside it. Global equity index funds historically deliver <strong>5–8% real</strong> over the long run; balanced funds 3–5%.',
      },
    },
    brokerageProduct({
      key: 'gia',
      name: 'General Investment Account (GIA)',
      nameGloss: 'gia',
      shortName: 'GIA',
      defaultMonthly: 150,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.15,
      note: `${gl('cgt')} on gains; ${gl('dividendAllowance', 'dividend tax')} above allowance`,
      info: {
        title: 'General Investment Account (GIA)',
        body: `Taxable ${gl('gia')} outside an ${gl('isa')}. No annual contribution cap and no withdrawal age — use for amounts above the <strong>£20 000/yr ${gl('isa')} allowance</strong>, inherited portfolios, or assets you cannot shelter. Realised capital gains and dividends are taxable each year (unlike inside an ${gl('isa')}).`,
        link: 'https://www.gov.uk/capital-gains-tax',
        linkText: 'gov.uk: Capital Gains Tax',
      },
      infoWithdrawTax: {
        title: 'GIA — capital gains & dividends',
        body: `Long-term capital gains: <strong>18%</strong> (basic-rate) or <strong>24%</strong> (higher/additional) on gains above the <strong>£3 000/yr</strong> ${gl('cgt')} allowance (2024/25). Dividends taxed at <strong>8.75%</strong> / <strong>33.75%</strong> above the <strong>£500/yr</strong> ${gl('dividendAllowance')}. Blended assumption <strong>20%</strong> on the modelled draw — raise if you expect to be a higher-rate taxpayer in retirement.`,
      },
    }),
    {
      key: 'sipp',
      name: 'SIPP (personal pension)',
      nameGloss: 'sipp',
      shortName: 'SIPP',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 250,
      defaultReturnRate: 0.06,
      defaultFees: 0.005, // SIPP platform + typical fund TER
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: `${gl('pcls', '25% tax-free lump sum')}; rest taxed as income`,
      info: {
        title: 'SIPP — Self-Invested Personal Pension',
        body: `Personal pension you control (${gl('sipp')}). Contributions get <strong>${gl('reliefAtSource', 'tax relief at source')}</strong> at your ${gl('marginalRate', 'marginal rate')} (basic-rate added automatically; higher-rate claimed via ${gl('selfAssessment')}). At retirement (currently 55, rising to 57), <strong>${gl('pcls', '25% can be taken tax-free')}</strong>; the remaining 75% is taxed as income when drawn.`,
        link: 'https://www.gov.uk/personal-pensions-your-rights',
        linkText: 'gov.uk: personal pensions',
      },
      infoWithdrawTax: {
        title: 'SIPP — withdrawal tax',
        body: 'Blended assumption: 25% of withdrawals tax-free, remaining 75% taxed at basic rate (20%) → roughly <strong>15%</strong> on the gross monthly draw. Edit if you expect a higher-rate retirement income.',
      },
      infoContributionBenefits: {
        title: 'SIPP — tax relief at source',
        body: `Enter the <strong>net amount</strong> you pay out of pocket. The model grosses up by your marginal income-tax rate (${gl('reliefAtSource')} — basic 20% → £80 net + £20 relief = £100 in pot; higher 40% → £60 net + £40 = £100). Capped at the <strong>£60 000/yr ${gl('annualAllowance')}</strong>. <strong>Simplification:</strong> in reality only basic-rate relief is added to the pot at source — higher-rate relief comes back as a <strong>tax refund</strong> (cash in hand) via ${gl('selfAssessment')}, which you'd have to reinvest yourself. The model instead adds all relief straight into the pot, so higher-rate contributions grow a little faster here than they would by default.`,
      },
    },
    {
      key: 'lisa',
      name: 'Lifetime ISA',
      nameGloss: 'lisa',
      shortName: 'LISA',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.003,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.08,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: '25% gov. bonus, max £4 000/yr',
      info: {
        title: 'Lifetime ISA',
        body: `For under-40s saving for a first home or retirement (${gl('lisa')}). Government adds a <strong>25% ${gl('stateBonus', 'bonus')}</strong> on contributions up to <strong>£4 000/yr</strong> (max £1 000 bonus). Tax-free withdrawals from age 60; earlier non-house withdrawals incur a 25% penalty.`,
        link: 'https://www.gov.uk/lifetime-isa',
        linkText: 'gov.uk: Lifetime ISA',
      },
    },
    {
      key: 'workplace',
      name: 'Workplace pension',
      shortName: 'Workplace',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 150,
      defaultReturnRate: 0.05,
      defaultFees: 0.005, // default workplace default funds (Nest etc.)
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.17,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: `${gl('employerMatch', 'Employer match')} (3% of gross, cap £400/mo)`,
      info: {
        title: 'Workplace pension (auto-enrolment)',
        body: `${gl('autoEnrolment', 'Auto-enrolment')} pension at your employer. Statutory minimum is <strong>5% employee + 3% employer</strong> of qualifying earnings, but many employers match more. Modelled here with a <strong>3%-of-gross ${gl('employerMatch', 'employer match')} capped at £400/mo</strong> — toggle and edit on the row.`,
        link: 'https://www.gov.uk/workplace-pensions',
        linkText: 'gov.uk: workplace pensions',
      },
      infoWithdrawTax: {
        title: 'Workplace pension — withdrawal tax',
        body: `Same as ${gl('sipp')}: 25% tax-free, remainder taxed as income. Blended assumption ~<strong>15%</strong>.`,
      },
      infoContributionBenefits: {
        title: 'Workplace pension — employer match',
        body: `Modelled as <strong>3% of gross salary</strong>, capped at <strong>£400/mo</strong>, on by default. The <strong>employee</strong> contribution is treated as gross (i.e. paid pre-tax via ${gl('netPayArrangement')} or already grossed up). If your scheme is ${gl('reliefAtSource')} instead, prefer ${gl('sipp')} for the explicit gross-up.`,
      },
    },
    {
      key: 'savings',
      name: 'Cash savings',
      shortName: 'Savings',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.04,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: `20% tax above the ${gl('personalSavingsAllowance', 'personal savings allowance')}`,
      info: {
        title: 'Cash savings',
        body: `Easy-access or fixed-term savings outside an ${gl('isa')}. First <strong>£1 000/yr</strong> of interest is tax-free under the ${gl('personalSavingsAllowance')} (basic-rate taxpayers); above that, taxed at your marginal rate. Useful for emergency funds; rarely beats inflation over decades.`,
      },
      infoWithdrawTax: {
        title: 'Cash savings — withdrawal tax',
        body: 'Withdrawing principal is never taxed; <strong>interest</strong> is taxed at your marginal rate beyond the savings allowance. Default 20% (basic-rate) applied to the modelled draw.',
      },
    },
    {
      key: 'premium',
      name: 'Premium Bonds',
      shortName: 'Premium',
      accent: '#6b7280',
      taxCategory: 'taxFree',
      defaultMonthly: 50,
      defaultReturnRate: 0.04,
      defaultFees: 0,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.03,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: `${gl('nsi')} prize draws, tax-free`,
      info: {
        title: 'Premium Bonds (NS&I)',
        body: `UK government savings product from ${gl('nsi')} where instead of interest you enter a monthly prize draw. The <strong>prize-fund rate is currently ≈ 4%</strong> annualised — but it's an expected average, not a guaranteed return. All prizes are <strong>tax-free</strong>. Max holding £50 000.`,
        link: 'https://www.nsandi.com/products/premium-bonds',
        linkText: 'NS&I: Premium Bonds',
      },
    },
    {
      key: 'gilts',
      name: 'UK gilts',
      shortName: 'Gilts',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.035,
      defaultFees: 0,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.03,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: 'Coupon taxed as income; no CGT on qualifying gilts',
      info: {
        title: 'UK government gilts',
        body: `British government bonds (conventional gilts, index-linked gilts, Treasury bills) bought via a broker or at <strong>DMO</strong> auctions. Coupon income is taxable as income. Qualifying gilt holdings are generally <strong>exempt from ${gl('cgt')}</strong> on redemption — a reason higher-rate taxpayers hold them outside an ${gl('isa')}.`,
        link: 'https://www.dmo.gov.uk/responsibilities/gilt-market/about-gilts/',
        linkText: 'DMO: About gilts',
      },
      infoReturnRate: {
        title: 'Gilts — expected return',
        body: '10-year conventional gilt yields track Bank of England rates: <strong>3–5%</strong> nominal in recent years. Index-linked gilts add RPI/CPI protection but quoted returns are harder to compare with equities.',
      },
      infoWithdrawTax: {
        title: 'Gilts — withdrawal tax',
        body: 'Coupon income taxed as <strong>income</strong> at your marginal rate (blended <strong>20%</strong> here). No CGT on qualifying gilts held to maturity; secondary-market sales of index-linked gilts can trigger CGT — not modelled separately.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForState,
    employerMatches: [
      {
        productKey: 'workplace',
        defaultMatchRate: 0.03,
        maxMonthly: 400,
        enabledByDefault: true,
      },
    ],
    stateSubsidies: [
      {
        productKey: 'lisa',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 4_000,
          rate: 0.25,
          maxAnnualSubsidy: 1_000,
        },
      },
      {
        productKey: 'sipp',
        kind: {
          type: 'pensionRelief',
          maxAnnualContribution: 60_000,
        },
      },
    ],
  },
}
