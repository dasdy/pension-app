import { gl } from '../glossary'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile } from './types'

// Simplified Dutch payroll → net. Income tax + national insurance premiums are
// bundled in the "loonbelasting" up to the second-bracket threshold; above that
// it's pure income tax. 2025 stylised rates:
//   - Bracket 1: 35.82% on first €38 441/yr (≈ €3 203/mo) — bundled IB + NI premiums
//   - Bracket 2: 37.48% up to €76 817/yr (≈ €6 401/mo)
//   - Bracket 3: 49.50% above
// Tax credits applied as a combined monthly flat: heffingskorting (~€280/mo) +
// arbeidskorting (~€460/mo at the median) ≈ €740/mo. Not statutory-complete.
const NL_BRACKET_1 = 3_203
const NL_BRACKET_2 = 6_401
const NL_RATE_1 = 0.3582
const NL_RATE_2 = 0.3748
const NL_RATE_3 = 0.495
const NL_MONTHLY_CREDITS = 740

function netSalaryNl(gross: number): number {
  if (gross <= 0) return 0
  let tax: number
  if (gross <= NL_BRACKET_1) {
    tax = gross * NL_RATE_1
  } else if (gross <= NL_BRACKET_2) {
    tax = NL_BRACKET_1 * NL_RATE_1 + (gross - NL_BRACKET_1) * NL_RATE_2
  } else {
    tax =
      NL_BRACKET_1 * NL_RATE_1 +
      (NL_BRACKET_2 - NL_BRACKET_1) * NL_RATE_2 +
      (gross - NL_BRACKET_2) * NL_RATE_3
  }
  tax = Math.max(0, tax - NL_MONTHLY_CREDITS)
  return Math.max(0, gross - tax)
}

// Stylised ZZP (self-employed) regime. Revenue is taken as monthly invoice.
// Approximations: zelfstandigenaftrek €2 470/yr deduction (≈ €206/mo);
// MKB-winstvrijstelling 12.7% of profit; Zvw 5.32% on profit up to ~€71k/yr.
// Then income-tax brackets above.
const NL_ZZP_DEDUCTION_MONTHLY = 206
const NL_ZZP_MKB_VRIJSTELLING = 0.127
const NL_ZVW_RATE = 0.0532
const NL_ZVW_BASE_CAP_MONTHLY = 71_628 / 12

function netSalaryNlZzp(gross: number): number {
  if (gross <= 0) return 0
  const profit = Math.max(0, gross - NL_ZZP_DEDUCTION_MONTHLY)
  const zvw = Math.min(profit, NL_ZVW_BASE_CAP_MONTHLY) * NL_ZVW_RATE
  const taxable = profit * (1 - NL_ZZP_MKB_VRIJSTELLING)
  // Apply same bracket schedule as employee, minus the labour credit (only
  // available to employees) — heffingskorting only.
  let tax: number
  if (taxable <= NL_BRACKET_1) {
    tax = taxable * NL_RATE_1
  } else if (taxable <= NL_BRACKET_2) {
    tax = NL_BRACKET_1 * NL_RATE_1 + (taxable - NL_BRACKET_1) * NL_RATE_2
  } else {
    tax =
      NL_BRACKET_1 * NL_RATE_1 +
      (NL_BRACKET_2 - NL_BRACKET_1) * NL_RATE_2 +
      (taxable - NL_BRACKET_2) * NL_RATE_3
  }
  tax = Math.max(0, tax - 280) // only heffingskorting, no arbeidskorting
  return Math.max(0, gross - zvw - tax)
}

/** Workplace pension: stylised employer match — 1:1 up to €250/mo. */
function workplaceMatchNl(monthly: number): number {
  return Math.min(250, monthly)
}

export const nl: CountryProfile = {
  id: 'nl',
  name: 'Netherlands',
  flag: '🇳🇱',
  currency: EUR('nl-NL'),
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 82 },
  // Macro defaults: CBS average gross wage 2024; HICP 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 4_450,
    necessaryExpensesMonthly: 1_700,
    statePensionMonthly: 1_500,
  },
  inflationAnnual: 0.025,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryNl,
  payrollBreakdownNote:
    `${gl('ib')} + ${gl('ni')} bundled 35.82% / 37.48% / 49.5% · ${gl('heffingskorting')} + ${gl('arbeidskorting')} ≈ €740/mo`,
  contractor: {
    checkboxLabel: 'Working as ZZP (self-employed)',
    modes: [
      {
        key: 'zzp',
        label: 'ZZP — eenmanszaak (self-employed)',
        netSalary: netSalaryNlZzp,
        breakdownNote:
          `${gl('zelfstandigenaftrek')} €2 470/yr · ${gl('mkbWinstvrijstelling')} 12.7% · ${gl('zvw')} 5.32% · ${gl('ib')} brackets`,
      },
    ],
  },
  statePensionLabel: 'AOW',
  statePensionProvider: 'SVB',
  livingStandardsMonthly: { modest: 1_700, middle: 3_600, comfortable: 4_900, ceiling: 6_700 },
  products: [
    {
      key: 'workplace',
      name: 'Workplace pension (2nd pillar)',
      shortName: 'Workplace',
      accent: '#c8553d',
      defaultMonthly: 300,
      defaultReturnRate: 0.05,
      defaultTaxRate: 0.37,
      defaultAllocationShare: 0.3,
      note: 'Employer match (modelled 1:1 up to €250/mo)',
      bonus: workplaceMatchNl,
      info: {
        title: 'Workplace pension (pensioenfonds, 2nd pillar)',
        body:
          'Mandatory or sector-collective pension scheme run by your employer. Contributions split between employee and employer; the employer share is the headline benefit. Payouts are taxed as income at retirement. Modelled here as a <strong>1:1 employer match capped at €250/mo</strong> for illustration — your real scheme may pay much more.',
      },
      infoWithdrawTax: {
        title: 'Workplace pension — withdrawal tax',
        body:
          'Payouts taxed as income, but pensioners drop into a lower-rate bracket (AOW recipients skip the AOW-premium component of bracket 1). Blended assumption ~<strong>37%</strong>; adjust if you expect to be in the top bracket in retirement.',
      },
    },
    {
      key: 'lijfrente',
      name: 'Lijfrente (3rd pillar)',
      shortName: 'Lijfrente',
      accent: '#6b8e4e',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultTaxRate: 0.37,
      defaultAllocationShare: 0.2,
      note: 'Deductible up to your jaarruimte',
      info: {
        title: 'Lijfrente (private annuity / 3rd pillar)',
        body:
          'Private retirement annuity used to top up the AOW and any workplace pension. Premiums are deductible up to your <strong>jaarruimte</strong> (a salary-based annual cap, ~13.3% of qualifying income minus existing pension build-up). Locked until retirement age and paid out as an annuity that is taxed as income.',
        link: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/aftrek-en-kortingen/content/lijfrente',
        linkText: 'Belastingdienst: lijfrente',
      },
      infoWithdrawTax: {
        title: 'Lijfrente — withdrawal tax',
        body:
          'Annuity payouts taxed as income at retirement. Same blended ~<strong>37%</strong> assumption as the workplace pension.',
      },
    },
    brokerageProduct({
      key: 'brokerage',
      defaultMonthly: 250,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.25,
      note: 'Box 3: tax on assumed return (~36%)',
      info: {
        title: 'Brokerage (Box 3)',
        body:
          'Self-directed ETF / stock portfolio. Held in <strong>Box 3</strong> for tax: instead of taxing realised gains, the Belastingdienst applies a <strong>flat ~36% rate to an assumed return</strong> on your assets above the heffingsvrij vermogen (~€57 000 single). The "werkelijk rendement" reform may replace this with actual-gain taxation from 2027.',
        link: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3',
        linkText: 'Belastingdienst: Box 3',
      },
      infoWithdrawTax: {
        title: 'Brokerage — Box 3 tax',
        body:
          '<strong>~36%</strong> on the assumed return (fictief rendement) of your net Box-3 assets above the threshold. Crude approximation of effective drag during accumulation.',
      },
    }),
    {
      key: 'lifeinsurance',
      name: 'Levensverzekering',
      shortName: 'Levensverz.',
      accent: '#d9a441',
      defaultMonthly: 100,
      defaultReturnRate: 0.03,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.05,
      note: 'KEW / unit-linked, fee-heavy',
      info: {
        title: 'Levensverzekering (life insurance)',
        body:
          'Endowment / unit-linked life insurance with a savings component. Older "Kapitaalverzekering Eigen Woning" (KEW) policies have favourable tax treatment if held long enough; newer policies sit in Box 3 like brokerage. Fees and commissions tend to be high — compare carefully with lijfrente.',
      },
      infoReturnRate: {
        title: 'Levensverzekering — expected return',
        body:
          'Unit-linked funds typically <strong>2–4%</strong> after fees. Watch out for entry loads and TER — quoted gross returns often don\'t match what lands in your account.',
      },
    },
    bankDepositsProduct({
      key: 'savings',
      defaultMonthly: 120,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.1,
      note: 'Box 3: tax on assumed return',
      infoWithdrawTax: {
        title: 'Bank deposits — Box 3 tax',
        body:
          'Cash savings are also in Box 3 but at a lower assumed return than investments. Effective drag is typically a fraction of a percent of the balance per year; modelled here as the same <strong>~36%</strong> on assumed return for simplicity.',
      },
    }),
    {
      key: 'staatsobligaties',
      name: 'Staatsobligaties (gov. bonds)',
      shortName: 'Bonds',
      accent: '#8a6a9c',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.1,
      note: 'Box 3: tax on assumed return',
      info: {
        title: 'Staatsobligaties (Dutch government bonds)',
        body:
          'Dutch government bonds (DSL — Dutch State Loans) issued by the Agent of the Treasury. Long-duration eurozone investment-grade exposure. Held in Box 3 like brokerage.',
        link: 'https://english.dsta.nl/',
        linkText: 'Dutch State Treasury Agency',
      },
      infoReturnRate: {
        title: 'Staatsobligaties — expected return',
        body:
          '10-year DSL yields track core eurozone rates — <strong>2–4%</strong> in recent years. Sensitive to ECB policy; can drop sharply when rates fall.',
      },
    },
  ],
}
