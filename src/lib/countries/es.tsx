import { GlossaryLink } from '../../components/GlossaryLink'
import type { AppState } from '../types'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile } from './types'

// Simplified Spanish payroll → net. Numbers tuned for UI defaults — IRPF varies
// by autonomous community; this uses the state schedule. Not statutory-complete.
//   - Employee social security: 6.35% (4.7% common contingencies + 1.55%
//     unemployment + 0.10% training)
//   - IRPF state brackets (stylised annual, /12 for monthly):
//     19% to €12 450, 24% to €20 200, 30% to €35 200, 37% to €60 000,
//     45% to €300 000, 47% above
//   - Personal allowance €5 550/yr (≈ €463/mo) modelled as a flat credit
const ES_SS_RATE = 0.0635
const ES_PERSONAL_CREDIT_MONTHLY = 463 // €5 550/yr × 19% → simplified as flat reduction below
const ES_BRACKETS: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 12_450 / 12, rate: 0.19 },
  { ceiling: 20_200 / 12, rate: 0.24 },
  { ceiling: 35_200 / 12, rate: 0.3 },
  { ceiling: 60_000 / 12, rate: 0.37 },
  { ceiling: 300_000 / 12, rate: 0.45 },
  { ceiling: Infinity, rate: 0.47 },
]

function irpfMonthly(taxable: number): number {
  let tax = 0
  let prevCeil = 0
  for (const { ceiling, rate } of ES_BRACKETS) {
    if (taxable <= prevCeil) break
    const band = Math.min(taxable, ceiling) - prevCeil
    tax += band * rate
    prevCeil = ceiling
  }
  return tax
}

/** Marginal IRPF rate on the next € of deductible contribution. */
export function pitMarginalRateEs(grossMonthly: number): number {
  const taxable = Math.max(0, grossMonthly * (1 - ES_SS_RATE))
  for (const b of ES_BRACKETS) {
    if (taxable <= b.ceiling) return b.rate
  }
  return ES_BRACKETS[ES_BRACKETS.length - 1].rate
}

function pitMarginalForStateEs(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateEs(grossMonthly)
}

function netSalaryEs(gross: number): number {
  if (gross <= 0) return 0
  const ss = gross * ES_SS_RATE
  const taxable = Math.max(0, gross - ss)
  const tax = Math.max(0, irpfMonthly(taxable) - ES_PERSONAL_CREDIT_MONTHLY * 0.19)
  return Math.max(0, gross - ss - tax)
}

// Stylised RETA (autónomos) regime — 2023 progressive cuotas based on net
// monthly income. Revenue is taken as monthly invoice; cuota is a flat amount
// chosen from your declared income band. IRPF applies to (revenue − cuota −
// stylised business expenses 5%).
function autonomosCuota(grossRevenue: number): number {
  // Rough 2024–25 tramos: minimum ~€230/mo for low income; ~€590/mo for upper
  // ranges. Interpolated by revenue.
  if (grossRevenue <= 670) return 230
  if (grossRevenue <= 1_166) return 257
  if (grossRevenue <= 1_300) return 281
  if (grossRevenue <= 1_500) return 297
  if (grossRevenue <= 1_700) return 320
  if (grossRevenue <= 1_850) return 350
  if (grossRevenue <= 2_030) return 380
  if (grossRevenue <= 2_330) return 410
  if (grossRevenue <= 2_760) return 440
  if (grossRevenue <= 3_190) return 480
  if (grossRevenue <= 3_620) return 525
  if (grossRevenue <= 4_050) return 565
  return 590
}

function netSalaryEsAutonomos(gross: number): number {
  if (gross <= 0) return 0
  const cuota = autonomosCuota(gross)
  // 5% blanket deduction for hard-to-evidence expenses (gastos de difícil
  // justificación), cap not modelled.
  const expenses = gross * 0.05
  const taxable = Math.max(0, gross - cuota - expenses)
  const tax = Math.max(0, irpfMonthly(taxable) - ES_PERSONAL_CREDIT_MONTHLY * 0.19)
  return Math.max(0, gross - cuota - tax)
}

export const es: CountryProfile = {
  id: 'es',
  name: 'Spain',
  flag: '🇪🇸',
  currency: EUR('es-ES'),
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 84 },
  // Macro defaults: INE EPA average gross wage 2024; CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 2_400,
    necessaryExpensesMonthly: 1_100,
    statePensionMonthly: 1_200,
  },
  inflationAnnual: 0.028,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryEs,
  payrollBreakdownNote: (
    <>
      social security 6.35% · <GlossaryLink term="irpf" /> 19%/24%/30%/37%/45%/47% · personal
      allowance €5 550/yr
    </>
  ),
  contractor: {
    checkboxLabel: 'Working as autónomo (self-employed)',
    modes: [
      {
        key: 'reta',
        label: 'RETA — autónomo (progressive cuota)',
        netSalary: netSalaryEsAutonomos,
        breakdownNote: (
          <>
            <GlossaryLink term="cuota" /> €230–590/mo based on income band · 5% gastos ·{' '}
            <GlossaryLink term="irpf" /> brackets
          </>
        ),
      },
    ],
  },
  statePensionLabel: 'State Pension',
  statePensionProvider: 'Seguridad Social',
  livingStandardsMonthly: { modest: 1_100, middle: 1_750, comfortable: 2_400, ceiling: 3_300 },
  products: [
    {
      key: 'planpensiones',
      name: 'Plan de pensiones',
      shortName: 'Plan pens.',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultFees: 0.012,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: 'Deductible up to €1 500/yr (individual)',
      info: {
        title: 'Plan de pensiones individual',
        body: 'Individual pension plan. Contributions are <strong>deductible from the IRPF base up to €1 500/yr</strong> (individual plans; €8 500/yr extra if your employer contributes to a workplace plan). Locked until retirement (with limited exceptions: 10-year vintage, unemployment, severe illness). Withdrawals taxed as ordinary income.',
        link: 'https://sede.agenciatributaria.gob.es/',
        linkText: 'Agencia Tributaria',
      },
      infoWithdrawTax: {
        title: 'Plan de pensiones — withdrawal tax',
        body: 'Withdrawals taxed as ordinary income (added to your IRPF base). Lump-sum withdrawals can benefit from a 40% reduction on contributions made before 2007. Blended assumption <strong>30%</strong>.',
      },
      infoContributionBenefits: {
        title: 'Plan de pensiones — IRPF deduction',
        body: 'Contributions are deducted from your IRPF base up to <strong>€1 500/yr</strong> (individual plans). The refund is computed at your marginal IRPF rate and reinvested into the pot each year. Add a <strong>Plan de empleo</strong> row for employer-plan contributions (shared deduction rules apply).',
      },
    },
    {
      key: 'planempleo',
      name: 'Plan de pensiones de empleo',
      shortName: 'Plan empleo',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.01,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.55, bonds: 0.35, cash: 0.1 },
      note: 'Deductible up to €8 500/yr (employee); employer match',
      info: {
        title: 'Plan de pensiones de empleo',
        body: 'Workplace pension plan sponsored by your employer. Employee contributions are <strong>deductible from the IRPF base up to €8 500/yr</strong> (on top of the €1 500/yr individual-plan allowance). Employer contributions are also deductible for the company and boost the pot — modelled here as an optional match. Locked until retirement with the same exceptions as individual plans.',
        link: 'https://sede.agenciatributaria.gob.es/',
        linkText: 'Agencia Tributaria',
      },
      infoWithdrawTax: {
        title: 'Plan de empleo — withdrawal tax',
        body: 'Withdrawals taxed as ordinary income (added to your IRPF base). Blended assumption <strong>30%</strong>.',
      },
      infoContributionBenefits: {
        title: 'Plan de empleo — IRPF deduction & employer match',
        body: 'Employee premiums are deducted up to <strong>€8 500/yr</strong> (inflation-linked). The refund is computed at your marginal IRPF rate and reinvested. Toggle the <strong>employer match</strong> if your company contributes on top of your salary sacrifice.',
      },
    },
    {
      key: 'pias',
      name: 'PIAS',
      shortName: 'PIAS',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 120,
      defaultReturnRate: 0.04,
      defaultFees: 0.018,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.4, bonds: 0.5, cash: 0.1 },
      note: 'Tax-free if held 5+ years & paid as annuity',
      info: {
        title: 'PIAS — Plan Individual de Ahorro Sistemático',
        body: 'Long-term savings insurance product. If held for <strong>at least 5 years</strong> and the accumulated capital is converted into a <strong>life annuity</strong>, the investment returns are exempt from IRPF. Annual contribution cap €8 000, cumulative cap €240 000. No upfront tax deduction — the benefit is at withdrawal.',
      },
      infoReturnRate: {
        title: 'PIAS — expected return',
        body: 'Typically <strong>2–5%</strong> depending on the underlying fund (conservative or unit-linked). Insurance fees and entry loads can be heavy — compare TER carefully.',
      },
      infoWithdrawTax: {
        title: 'PIAS — withdrawal tax',
        body: '<strong>0%</strong> on returns if held 5+ years and converted to a life annuity. Lump-sum or early withdrawals taxed as savings income (19%/21%/23%/27%/28% brackets).',
      },
    },
    brokerageProduct({
      key: 'fondos',
      name: 'Fondos / brokerage',
      shortName: 'Fondos',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.21,
      defaultAllocationShare: 0.35,
      note: 'Savings income: 19%/21%/23%/27%/28%',
      infoWithdrawTax: {
        title: 'Fondos / brokerage — savings-income tax',
        body: 'Realised gains and dividends taxed under the savings-income schedule: <strong>19%</strong> to €6 000, <strong>21%</strong> to €50 000, <strong>23%</strong> to €200 000, <strong>27%</strong> to €300 000, <strong>28%</strong> above. Spanish-domiciled mutual funds can be <strong>swapped between funds without realising gains</strong> (traspasos) — useful for rebalancing without tax drag.',
      },
    }),
    {
      key: 'segurovida',
      name: 'Seguro de vida ahorro',
      shortName: 'Seg. vida',
      accent: '#d9a441',
      taxCategory: 'taxable',
      defaultMonthly: 60,
      defaultReturnRate: 0.03,
      defaultFees: 0.02,
      defaultTaxRate: 0.21,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      note: 'Unit-linked / savings life insurance',
      info: {
        title: 'Seguro de vida ahorro',
        body: 'Savings life-insurance products (unit-linked or guaranteed). Generally taxed as savings income on withdrawal. Often bundled with mortgage products — fees and surrender charges can be heavy. Compare with PIAS, which has a clearer tax benefit.',
      },
      infoReturnRate: {
        title: 'Seguro de vida — expected return',
        body: 'Guaranteed-rate policies <strong>1–3%</strong>; unit-linked <strong>3–5%</strong> after fees. Quoted gross returns rarely match what reaches your account — read the TER.',
      },
    },
    bankDepositsProduct({
      key: 'depositos',
      defaultMonthly: 100,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.15,
      note: 'Savings income: 19%/21%/23% on interest',
      infoWithdrawTax: {
        title: 'Bank deposits — savings-income tax',
        body: 'Interest taxed under the savings-income schedule: <strong>19%</strong> to €6 000, <strong>21%</strong> to €50 000, <strong>23%</strong> above. Withheld at source by the bank. Principal is never taxed.',
      },
    }),
    {
      key: 'bonos',
      name: 'Bonos del Estado',
      shortName: 'Bonos',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: 'Savings income on coupon',
      info: {
        title: 'Bonos del Estado / Letras del Tesoro',
        body: 'Spanish government debt: Letras (≤ 12mo, zero-coupon), Bonos (3–5yr) and Obligaciones (10–30yr). Sold at primary auctions and on the secondary market. Investment-grade exposure to eurozone rates.',
        link: 'https://www.tesoro.es/',
        linkText: 'Tesoro Público',
      },
      infoReturnRate: {
        title: 'Bonos — expected return',
        body: '10-year Bono yields track ECB rates and the Bund-spread: <strong>2–4%</strong> in recent years. Shorter Letras pay slightly less.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForStateEs,
    taxDeductionPools: [
      {
        id: 'es-plan-individual',
        annualCap: 1_500,
        eligibleKeys: ['planpensiones'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
      {
        id: 'es-plan-empleo',
        annualCap: 8_500,
        eligibleKeys: ['planempleo'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'planempleo',
        defaultMatchRate: 0.05,
        maxMonthly: 300,
        enabledByDefault: false,
      },
    ],
  },
}
