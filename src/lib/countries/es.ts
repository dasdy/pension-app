import { bracketRate, bracketTax, withoutState } from '../tax'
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
  return bracketTax(taxable, ES_BRACKETS)
}

/** Marginal IRPF rate on the next € of deductible contribution. */
export function pitMarginalRateEs(grossMonthly: number): number {
  const taxable = Math.max(0, grossMonthly * (1 - ES_SS_RATE))
  return bracketRate(taxable, ES_BRACKETS)
}

function netSalaryEs(gross: number): number {
  if (gross <= 0) return 0
  const ss = gross * ES_SS_RATE
  const taxable = Math.max(0, gross - ss)
  const tax = Math.max(0, irpfMonthly(taxable) - ES_PERSONAL_CREDIT_MONTHLY * 0.19)
  return Math.max(0, gross - ss - tax)
}

// Stylised RETA (autónomos) regime — 2024–25 progressive cuotas based on declared
// monthly income. Revenue is taken as monthly invoice; cuota is a flat amount
// chosen from your income band. IRPF applies to (revenue − cuota − stylised 5%
// gastos de difícil justificación).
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
  nameKey: 'countries:es.name',
  flag: '🇪🇸',
  currency: EUR('es-ES'),
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 84 },
  // Macro defaults: INE EPA mean gross wage 2024 (€2 385.6); CPI 2024 ~2.8%; Seguridad
  // Social pensión media de jubilación ~€1 450 (2024); WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 2_400,
    necessaryExpensesMonthly: 1_100,
    statePensionMonthly: 1_450,
  },
  inflationAnnual: 0.028,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryEs,
  payrollBreakdownNoteKey: 'countries:es.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:es.contractor.checkboxLabel',
    modes: [
      {
        key: 'reta',
        labelKey: 'countries:es.contractor.modes.reta.label',
        netSalary: netSalaryEsAutonomos,
        breakdownNote: { key: 'countries:es.contractor.modes.reta.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:es.statePensionLabel',
  statePensionProviderKey: 'countries:es.statePensionProvider',
  statePensionProviderGloss: 'seguridadSocial',
  livingStandardsMonthly: { modest: 1_100, middle: 1_750, comfortable: 2_400, ceiling: 3_300 },
  products: [
    {
      key: 'planpensiones',
      nameKey: 'countries:es.products.planpensiones.name',
      nameGloss: 'planDePensiones',
      shortNameKey: 'countries:es.products.planpensiones.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultFees: 0.012,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:es.products.planpensiones.note',
      info: {
        key: 'countries:es.products.planpensiones.info',
        link: 'https://sede.agenciatributaria.gob.es/',
      },
      infoWithdrawTax: { key: 'countries:es.products.planpensiones.infoWithdrawTax' },
      infoContributionBenefits: {
        key: 'countries:es.products.planpensiones.infoContributionBenefits',
      },
    },
    {
      key: 'planempleo',
      nameKey: 'countries:es.products.planempleo.name',
      nameGloss: 'planDeEmpleo',
      shortNameKey: 'countries:es.products.planempleo.shortName',
      accent: '#d9a441',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.01,
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.55, bonds: 0.35, cash: 0.1 },
      noteKey: 'countries:es.products.planempleo.note',
      info: {
        key: 'countries:es.products.planempleo.info',
        link: 'https://sede.agenciatributaria.gob.es/',
      },
      infoWithdrawTax: { key: 'countries:es.products.planempleo.infoWithdrawTax' },
      infoContributionBenefits: {
        key: 'countries:es.products.planempleo.infoContributionBenefits',
      },
    },
    {
      key: 'pias',
      nameKey: 'countries:es.products.pias.name',
      nameGloss: 'pias',
      shortNameKey: 'countries:es.products.pias.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 120,
      defaultReturnRate: 0.04,
      defaultFees: 0.018,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.4, bonds: 0.5, cash: 0.1 },
      noteKey: 'countries:es.products.pias.note',
      info: { key: 'countries:es.products.pias.info' },
      infoReturnRate: { key: 'countries:es.products.pias.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:es.products.pias.infoWithdrawTax' },
    },
    brokerageProduct({
      key: 'fondos',
      nameKey: 'countries:es.products.fondos.name',
      shortNameKey: 'countries:es.products.fondos.shortName',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.21,
      defaultAllocationShare: 0.35,
      noteKey: 'countries:es.products.fondos.note',
      infoWithdrawTax: { key: 'countries:es.products.fondos.infoWithdrawTax' },
    }),
    {
      key: 'segurovida',
      nameKey: 'countries:es.products.segurovida.name',
      shortNameKey: 'countries:es.products.segurovida.shortName',
      accent: '#36a2b4', // --teal
      taxCategory: 'taxable',
      defaultMonthly: 60,
      defaultReturnRate: 0.03,
      defaultFees: 0.02,
      defaultTaxRate: 0.21,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      noteKey: 'countries:es.products.segurovida.note',
      info: { key: 'countries:es.products.segurovida.info' },
      infoReturnRate: { key: 'countries:es.products.segurovida.infoReturnRate' },
    },
    bankDepositsProduct({
      key: 'depositos',
      defaultMonthly: 100,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.15,
      noteKey: 'countries:es.products.depositos.note',
      infoWithdrawTax: { key: 'countries:es.products.depositos.infoWithdrawTax' },
    }),
    {
      key: 'bonos',
      nameKey: 'countries:es.products.bonos.name',
      shortNameKey: 'countries:es.products.bonos.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.19,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:es.products.bonos.note',
      info: { key: 'countries:es.products.bonos.info', link: 'https://www.tesoro.es/' },
      infoReturnRate: { key: 'countries:es.products.bonos.infoReturnRate' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateEs),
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
    maxTotalDeductibleAnnual: 10_000,
    maxTotalDeductibleInflationLinked: true,
    maxDeductibleFractionOfNetIncome: 0.3,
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
