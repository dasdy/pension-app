import { gl } from '../glossary'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile } from './types'

// Simplified Portuguese payroll → net. 2025 stylised:
//   - Employee social security (Segurança Social): 11% of gross
//   - IRS progressive (9 brackets, stylised monthly ceilings):
//       13.25% to €679, 18% to €1 029, 23% to €1 423, 26% to €1 836,
//       32.75% to €2 360, 37% to €3 067, 43.5% to €6 678, 45% to €17 925,
//       48% above
//   - Personal deduction modelled as a flat €100/mo for the median earner.
//     (Statutory mínimo de existência is more complex.)
const PT_SS_RATE = 0.11
const PT_PERSONAL_CREDIT_MONTHLY = 100
const PT_BRACKETS: ReadonlyArray<{ ceiling: number; rate: number }> = [
  { ceiling: 679, rate: 0.1325 },
  { ceiling: 1_029, rate: 0.18 },
  { ceiling: 1_423, rate: 0.23 },
  { ceiling: 1_836, rate: 0.26 },
  { ceiling: 2_360, rate: 0.3275 },
  { ceiling: 3_067, rate: 0.37 },
  { ceiling: 6_678, rate: 0.435 },
  { ceiling: 17_925, rate: 0.45 },
  { ceiling: Infinity, rate: 0.48 },
]

function irsMonthly(taxable: number): number {
  let tax = 0
  let prevCeil = 0
  for (const { ceiling, rate } of PT_BRACKETS) {
    if (taxable <= prevCeil) break
    const band = Math.min(taxable, ceiling) - prevCeil
    tax += band * rate
    prevCeil = ceiling
  }
  return tax
}

function netSalaryPt(gross: number): number {
  if (gross <= 0) return 0
  const ss = gross * PT_SS_RATE
  const taxable = Math.max(0, gross - ss)
  const tax = Math.max(0, irsMonthly(taxable) - PT_PERSONAL_CREDIT_MONTHLY)
  return Math.max(0, gross - ss - tax)
}

// Stylised "regime simplificado" for self-employed (categoria B, < €200k/yr
// revenue): 75% of revenue is taxable income (for typical services); SS at
// 21.4% paid on 70% of revenue. Revenue interpreted as monthly invoice.
const PT_SIMPL_TAXABLE_RATIO = 0.75
const PT_SIMPL_SS_RATE = 0.214
const PT_SIMPL_SS_BASE = 0.7

function netSalaryPtSimplificado(gross: number): number {
  if (gross <= 0) return 0
  const ss = gross * PT_SIMPL_SS_BASE * PT_SIMPL_SS_RATE
  const taxable = gross * PT_SIMPL_TAXABLE_RATIO
  const tax = Math.max(0, irsMonthly(taxable) - PT_PERSONAL_CREDIT_MONTHLY)
  return Math.max(0, gross - ss - tax)
}

export const pt: CountryProfile = {
  id: 'pt',
  name: 'Portugal',
  flag: '🇵🇹',
  currency: EUR('pt-PT'),
  demographics: { currentAge: 25, retireAge: 66, lifeExpectancy: 81 },
  // Macro defaults: INE average gross remuneration 2024; CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 1_600,
    necessaryExpensesMonthly: 900,
    statePensionMonthly: 600,
  },
  inflationAnnual: 0.026,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryPt,
  payrollBreakdownNote: `social security 11% · ${gl('irs')} 13.25%–48% (9 brackets) · stylised €100/mo credit`,
  contractor: {
    checkboxLabel: 'Working as recibos verdes (self-employed)',
    modes: [
      {
        key: 'simplificado',
        label: 'Regime simplificado — categoria B',
        netSalary: netSalaryPtSimplificado,
        breakdownNote: `75% of revenue taxable · SS 21.4% on 70% of revenue · ${gl('irs')} brackets`,
      },
    ],
  },
  statePensionLabel: 'State Pension',
  statePensionProvider: 'Segurança Social',
  livingStandardsMonthly: { modest: 900, middle: 1_300, comfortable: 1_750, ceiling: 2_400 },
  products: [
    {
      key: 'ppr',
      name: 'PPR',
      shortName: 'PPR',
      accent: '#c8553d',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.2,
      note: 'Deductible up to €400/yr (€300 if 35–50, €200 if 50+)',
      info: {
        title: 'PPR — Plano Poupança Reforma',
        body:
          'Long-term retirement plan, the headline tax-advantaged product in Portugal. Contributions get an <strong>IRS credit of 20%</strong>, capped at <strong>€400/yr (under 35), €350/yr (35–50), or €300/yr (50+)</strong>. Withdrawals after age 60 (or 5+ years for retirement / unemployment / illness) taxed at <strong>8%</strong>; early withdrawals taxed at 21.5% plus repayment of past credits.',
        link: 'https://www.cmvm.pt/',
        linkText: 'CMVM',
      },
      infoReturnRate: {
        title: 'PPR — expected annual return',
        body:
          'PPR funds vary widely: conservative fixed-income PPRs <strong>2–4%</strong>, balanced PPRs <strong>4–6%</strong>, equity-heavy PPRs <strong>5–8%</strong>. Insurance-wrapped PPRs ("PPR-Seguros") often have higher fees than fund-based ones.',
      },
      infoWithdrawTax: {
        title: 'PPR — withdrawal tax',
        body:
          '<strong>8%</strong> on gains if withdrawn under qualifying conditions (age 60+, unemployment, severe illness, mortgage payment, or 5+ years to retirement). Non-qualifying early withdrawals taxed at the higher of <strong>21.5%</strong> or your marginal IRS rate, plus past credits must be repaid.',
      },
    },
    {
      key: 'pprseguros',
      name: 'PPR-Seguros',
      shortName: 'PPR-Seg.',
      accent: '#6b8e4e',
      defaultMonthly: 60,
      defaultReturnRate: 0.03,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.1,
      note: 'Insurance-wrapped PPR with capital guarantee',
      info: {
        title: 'PPR-Seguros (insurance-wrapped PPR)',
        body:
          'Insurance variant of the PPR, often marketed with a <strong>capital guarantee</strong> and a small annual minimum return. Same tax treatment as fund-PPRs (IRS credit on contributions, 8% on withdrawals under qualifying conditions). Fees tend to be higher — check the TER before committing.',
      },
      infoReturnRate: {
        title: 'PPR-Seguros — expected return',
        body:
          'Guaranteed-rate PPR-Seguros pay <strong>0.5–2%</strong> baseline, plus a profit-sharing bonus that historically adds up to <strong>3–4%</strong> total. Read the contract for the guarantee mechanics.',
      },
    },
    brokerageProduct({
      key: 'brokerage',
      name: 'Brokerage (ações / ETFs)',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.3,
      note: '28% on realised gains (or marginal IRS)',
      infoWithdrawTax: {
        title: 'Brokerage — withdrawal tax',
        body:
          '<strong>28% flat</strong> on realised capital gains and dividends, or your marginal IRS rate if you opt for "englobamento". Positions held <strong>more than 1 year</strong> may benefit from englobamento at 50% of the gain. Gains on assets held <strong>less than 1 year</strong> are always taxed at your marginal rate if you\'re in the top brackets — check current rules.',
      },
    }),
    {
      key: 'certificados',
      name: 'Certificados de Aforro',
      shortName: 'Cert. Aforro',
      accent: '#d9a441',
      defaultMonthly: 80,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.1,
      note: 'State savings certificates, max €250k/holder',
      info: {
        title: 'Certificados de Aforro (state savings certificates)',
        body:
          'State-issued retail savings product (série E) with a base rate indexed to <strong>Euribor 3M</strong>, plus a permanence bonus. Capped at <strong>€250 000</strong> per holder. Capital-guaranteed and very liquid (3-month notice). Interest taxed at the standard 28% withholding.',
        link: 'https://www.igcp.pt/',
        linkText: 'IGCP — Treasury',
      },
      infoReturnRate: {
        title: 'Certificados de Aforro — expected return',
        body:
          'Base rate = Euribor 3M capped at 2.5% (série E), plus a permanence bonus of up to 1.75% from year 5 onwards. Recent yields: <strong>2.5–3.5%</strong>. Below pure brokerage but above bank deposits.',
      },
      infoWithdrawTax: {
        title: 'Certificados — withdrawal tax',
        body:
          '<strong>28%</strong> withholding on interest. Principal is never taxed.',
      },
    },
    bankDepositsProduct({
      key: 'deposits',
      defaultMonthly: 80,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.1,
      note: '28% withholding on interest',
      infoWithdrawTax: {
        title: 'Bank deposits — withdrawal tax',
        body:
          '<strong>28%</strong> withholding on interest, deducted automatically by the bank. Principal is never taxed.',
      },
    }),
    {
      key: 'lifeinsurance',
      name: 'Seguro de vida',
      shortName: 'Seg. vida',
      accent: '#8a6a9c',
      defaultMonthly: 40,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.05,
      note: 'Reduced tax if held 5+ / 8+ years',
      info: {
        title: 'Seguro de vida (life insurance with savings)',
        body:
          'Endowment / unit-linked life insurance. Tax on gains is reduced if held long enough: <strong>22.4%</strong> if 5+ years, <strong>11.2%</strong> if 8+ years (compared with 28% flat for shorter holding). Fees and surrender charges can be heavy — compare carefully with PPRs and brokerage.',
      },
      infoReturnRate: {
        title: 'Seguro de vida — expected return',
        body:
          'Guaranteed portion <strong>1–3%</strong>; total return including bonuses rarely exceeds <strong>3–5%</strong> after fees.',
      },
      infoWithdrawTax: {
        title: 'Seguro de vida — withdrawal tax',
        body:
          'Default <strong>22.4%</strong> (5+ year holding). Drops to <strong>11.2%</strong> if held 8+ years and the bulk of premiums are paid in the first half of the contract life.',
      },
    },
  ],
}
