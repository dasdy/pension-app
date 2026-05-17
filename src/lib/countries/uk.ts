import type { CountryProfile } from './types'

// Simplified UK payroll → net (PAYE + NI). Not statutory-complete — covers the common bands only.
// Annual personal allowance £12 570; basic rate 20% up to £50 270; higher rate 40% above.
// NI: 8% between primary threshold (£12 570) and upper earnings limit (£50 270); 2% above.
// Numbers tuned for UI defaults — review before treating as advice.
const PA_MONTHLY = 1_047.5 // £12 570 / 12
const UEL_MONTHLY = 4_189 // £50 270 / 12
const TAX_BASIC = 0.2
const TAX_HIGHER = 0.4
const NI_MAIN = 0.08
const NI_UPPER = 0.02

function netSalaryUk(gross: number): number {
  if (gross <= 0) return 0
  // Income tax
  let tax = 0
  if (gross > PA_MONTHLY) {
    const basicBand = Math.min(gross, UEL_MONTHLY) - PA_MONTHLY
    tax += basicBand * TAX_BASIC
    if (gross > UEL_MONTHLY) tax += (gross - UEL_MONTHLY) * TAX_HIGHER
  }
  // National Insurance
  let ni = 0
  if (gross > PA_MONTHLY) {
    const mainBand = Math.min(gross, UEL_MONTHLY) - PA_MONTHLY
    ni += mainBand * NI_MAIN
    if (gross > UEL_MONTHLY) ni += (gross - UEL_MONTHLY) * NI_UPPER
  }
  return Math.max(0, gross - tax - ni)
}

/** LISA: 25% government bonus on contributions up to £4 000/yr (≈ £333/mo) → bonus capped at £83.33/mo. */
function lisaBonus(monthly: number): number {
  return Math.min(83.33, monthly * 0.25)
}

/** Workplace pension: stylised employer match — 100% of your contribution up to £200/mo. */
function workplaceMatch(monthly: number): number {
  return Math.min(200, monthly)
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
  netSalary: netSalaryUk,
  payrollBreakdownNote: 'income tax 20%/40% · NI 8%/2% · personal allowance £12 570/yr',
  statePensionLabel: 'State Pension',
  statePensionProvider: 'DWP',
  livingStandardsMonthly: { modest: 1_500, middle: 2_500, comfortable: 3_400, ceiling: 4_600 },
  products: [
    {
      key: 'isa',
      name: 'Stocks & shares ISA',
      shortName: 'ISA',
      accent: '#4a6b8a',
      defaultMonthly: 300,
      defaultReturnRate: 0.06,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.35,
      note: 'Tax-free wrapper, £20 000/yr limit',
      info: {
        title: 'Stocks & shares ISA',
        body:
          'Tax-free investment wrapper. Up to <strong>£20 000/yr</strong> can be paid in across all your ISAs combined. Capital gains and dividends inside the ISA are <strong>not taxable</strong>. Most flexible long-term bucket — no minimum hold, no withdrawal age.',
        link: 'https://www.gov.uk/individual-savings-accounts',
        linkText: 'gov.uk: ISAs',
      },
      infoReturnRate: {
        title: 'ISA — expected annual return',
        body:
          'Driven by what you hold inside it. Global equity index funds historically deliver <strong>5–8% real</strong> over the long run; balanced funds 3–5%.',
      },
    },
    {
      key: 'sipp',
      name: 'SIPP (personal pension)',
      shortName: 'SIPP',
      accent: '#c8553d',
      defaultMonthly: 250,
      defaultReturnRate: 0.06,
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.25,
      note: '25% tax-free lump sum; rest taxed as income',
      info: {
        title: 'SIPP — Self-Invested Personal Pension',
        body:
          'Personal pension you control. Contributions get <strong>tax relief at your marginal rate</strong> (basic-rate added automatically; higher-rate claimed via Self Assessment). At retirement (currently 55, rising to 57), <strong>25% can be taken tax-free</strong>; the remaining 75% is taxed as income when drawn.',
        link: 'https://www.gov.uk/personal-pensions-your-rights',
        linkText: 'gov.uk: personal pensions',
      },
      infoWithdrawTax: {
        title: 'SIPP — withdrawal tax',
        body:
          'Blended assumption: 25% of withdrawals tax-free, remaining 75% taxed at basic rate (20%) → roughly <strong>15%</strong> on the gross monthly draw. Edit if you expect a higher-rate retirement income.',
      },
    },
    {
      key: 'lisa',
      name: 'Lifetime ISA',
      shortName: 'LISA',
      accent: '#6b8e4e',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      note: '25% gov. bonus, max £4 000/yr',
      bonus: lisaBonus,
      info: {
        title: 'Lifetime ISA',
        body:
          'For under-40s saving for a first home or retirement. Government adds a <strong>25% bonus</strong> on contributions up to <strong>£4 000/yr</strong> (max £1 000 bonus). Tax-free withdrawals from age 60; earlier non-house withdrawals incur a 25% penalty.',
        link: 'https://www.gov.uk/lifetime-isa',
        linkText: 'gov.uk: Lifetime ISA',
      },
    },
    {
      key: 'workplace',
      name: 'Workplace pension',
      shortName: 'Workplace',
      accent: '#d9a441',
      defaultMonthly: 150,
      defaultReturnRate: 0.05,
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.2,
      note: 'Employer match (modelled 1:1 up to £200/mo)',
      bonus: workplaceMatch,
      info: {
        title: 'Workplace pension (auto-enrolment)',
        body:
          'Auto-enrolment pension at your employer. Minimum legal contributions are <strong>5% employee + 3% employer</strong> of qualifying earnings, but many employers match more. Modelled here as a <strong>1:1 employer match capped at £200/mo</strong> for illustration — edit the cap in code if your scheme is different.',
        link: 'https://www.gov.uk/workplace-pensions',
        linkText: 'gov.uk: workplace pensions',
      },
      infoWithdrawTax: {
        title: 'Workplace pension — withdrawal tax',
        body:
          'Same as SIPP: 25% tax-free, remainder taxed as income. Blended assumption ~<strong>15%</strong>.',
      },
    },
    {
      key: 'savings',
      name: 'Cash savings',
      shortName: 'Savings',
      accent: '#8a6a9c',
      defaultMonthly: 100,
      defaultReturnRate: 0.03,
      defaultTaxRate: 0.2,
      defaultAllocationShare: 0.05,
      note: '20% tax above the personal savings allowance',
      info: {
        title: 'Cash savings',
        body:
          'Easy-access or fixed-term savings outside an ISA. First <strong>£1 000/yr</strong> of interest is tax-free under the Personal Savings Allowance (basic-rate taxpayers); above that, taxed at your marginal rate. Useful for emergency funds; rarely beats inflation over decades.',
      },
      infoWithdrawTax: {
        title: 'Cash savings — withdrawal tax',
        body:
          'Withdrawing principal is never taxed; <strong>interest</strong> is taxed at your marginal rate beyond the savings allowance. Default 20% (basic-rate) applied to the modelled draw.',
      },
    },
    {
      key: 'premium',
      name: 'Premium Bonds',
      shortName: 'Premium',
      accent: '#6b7280',
      defaultMonthly: 50,
      defaultReturnRate: 0.04,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.05,
      note: 'NS&I prize draws, tax-free',
      info: {
        title: 'Premium Bonds (NS&I)',
        body:
          'UK government savings product where instead of interest you enter a monthly prize draw. The <strong>prize-fund rate is currently ≈ 4%</strong> annualised — but it\'s an expected average, not a guaranteed return. All prizes are <strong>tax-free</strong>. Max holding £50 000.',
        link: 'https://www.nsandi.com/products/premium-bonds',
        linkText: 'NS&I: Premium Bonds',
      },
    },
  ],
}
