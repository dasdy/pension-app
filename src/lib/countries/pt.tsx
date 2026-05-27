import { GlossaryLink } from '../../components/GlossaryLink'
import { gl } from '../glossary'
import type { AppState } from '../types'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile } from './types'

// Portuguese payroll → net. 2025 statutory rates (OE 2025 reform):
//   - Employee social security (Segurança Social): 11% of gross
//   - IRS progressive 9-bracket schedule (annual taxable, /12 for monthly):
//       13.0% to €8 059, 16.5% to €12 160, 22.0% to €17 233, 25.0% to €22 306,
//       32.0% to €28 400, 35.5% to €41 629, 43.5% to €44 987, 45.0% to €83 696,
//       48.0% above. Rates in brackets 1–6 cut vs 2024 (OE2025 art. 99-A).
//   - Personal deduction modelled as a flat €100/mo for the median earner.
//     (Statutory mínimo de existência is more complex.)
const PT_SS_RATE = 0.11
const PT_PERSONAL_CREDIT_MONTHLY = 100
const PT_BRACKETS: readonly { ceiling: number; rate: number }[] = [
  { ceiling: 8_059 / 12, rate: 0.13 },
  { ceiling: 12_160 / 12, rate: 0.165 },
  { ceiling: 17_233 / 12, rate: 0.22 },
  { ceiling: 22_306 / 12, rate: 0.25 },
  { ceiling: 28_400 / 12, rate: 0.32 },
  { ceiling: 41_629 / 12, rate: 0.355 },
  { ceiling: 44_987 / 12, rate: 0.435 },
  { ceiling: 83_696 / 12, rate: 0.45 },
  { ceiling: Infinity, rate: 0.48 },
]
// IRS-Jovem 2025: exempts a fraction of labour income (cap 55× IAS).
// IAS 2025 = €522.50, so the annual ceiling is €28 737.50 (≈ €2 394.79/mo).
const PT_JOVEM_CAP_MONTHLY = (55 * 522.5) / 12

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

/** Marginal IRS rate on the next € of taxable income, evaluated at the user's
 * post-SS monthly taxable. The PT bracket schedule already lives in
 * `PT_BRACKETS`; this just finds which one contains the taxable amount. Not
 * used to model PPR (a tax credit, not a deduction), but the contribution-
 * benefits engine requires the field for tax-refund computations. */
export function pitMarginalRatePt(grossMonthly: number): number {
  if (grossMonthly <= 0) return 0
  const taxable = Math.max(0, grossMonthly - grossMonthly * PT_SS_RATE)
  for (const { ceiling, rate } of PT_BRACKETS) {
    if (taxable <= ceiling) return rate
  }
  return PT_BRACKETS[PT_BRACKETS.length - 1]?.rate ?? 0
}

function pitMarginalForStatePt(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRatePt(grossMonthly)
}

// IRS-Jovem (2025): under-35s in their first 10 years of work get a tiered IRS
// reduction on labour income (categoria A or B), capped at 55× IAS/yr. We model
// it by exempting `min(labour, cap) × reliefFraction` from the IRS taxable base.
// This is an approximation — strict rule is "isento com englobamento" (still
// counts for marginal rate determination). Effective net is within ~1–2pp.
function netSalaryPtJovem(gross: number, reliefFraction: number): number {
  if (gross <= 0) return 0
  const ss = gross * PT_SS_RATE
  const taxableBase = Math.max(0, gross - ss)
  const exempt = Math.min(taxableBase, PT_JOVEM_CAP_MONTHLY) * reliefFraction
  const taxAfterRelief = Math.max(0, taxableBase - exempt)
  const tax = Math.max(0, irsMonthly(taxAfterRelief) - PT_PERSONAL_CREDIT_MONTHLY)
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
  payrollBreakdownNote: (
    <>
      <GlossaryLink term="segurancaSocial">Segurança Social</GlossaryLink> 11% ·{' '}
      <GlossaryLink term="irs" /> 13%–48% (9 brackets, 2025) · stylised €100/mo credit
    </>
  ),
  contractor: {
    checkboxLabel: 'Self-employed or IRS-Jovem (special regime)',
    modes: [
      {
        key: 'simplificado',
        label: (
          <>
            <GlossaryLink term="recibosVerdes">Recibos verdes</GlossaryLink> — regime simplificado
            (cat. B)
          </>
        ),
        netSalary: netSalaryPtSimplificado,
        breakdownNote: (
          <>
            75% of revenue taxable · SS 21.4% on 70% of revenue · <GlossaryLink term="irs" />{' '}
            brackets
          </>
        ),
      },
      {
        key: 'jovem-y1',
        label: 'IRS-Jovem — year 1 (100% relief)',
        netSalary: (g) => netSalaryPtJovem(g, 1.0),
        breakdownNote: (
          <>
            100% <GlossaryLink term="irsJovem">IRS-Jovem</GlossaryLink> relief on labour income up
            to 55× <GlossaryLink term="ias" /> (~€28 738/yr) · SS 11%
          </>
        ),
      },
      {
        key: 'jovem-y2-4',
        label: 'IRS-Jovem — years 2–4 (75% relief)',
        netSalary: (g) => netSalaryPtJovem(g, 0.75),
        breakdownNote: (
          <>
            75% <GlossaryLink term="irsJovem">IRS-Jovem</GlossaryLink> relief on labour income up to
            55× <GlossaryLink term="ias" /> · SS 11%
          </>
        ),
      },
      {
        key: 'jovem-y5-7',
        label: 'IRS-Jovem — years 5–7 (50% relief)',
        netSalary: (g) => netSalaryPtJovem(g, 0.5),
        breakdownNote: (
          <>
            50% <GlossaryLink term="irsJovem">IRS-Jovem</GlossaryLink> relief on labour income up to
            55× <GlossaryLink term="ias" /> · SS 11%
          </>
        ),
      },
      {
        key: 'jovem-y8-10',
        label: 'IRS-Jovem — years 8–10 (25% relief)',
        netSalary: (g) => netSalaryPtJovem(g, 0.25),
        breakdownNote: (
          <>
            25% <GlossaryLink term="irsJovem">IRS-Jovem</GlossaryLink> relief on labour income up to
            55× <GlossaryLink term="ias" /> · SS 11%
          </>
        ),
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
      taxCategory: 'taxDeferred',
      defaultMonthly: 100,
      defaultReturnRate: 0.05,
      defaultFees: 0.01,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: '20% IRS credit, capped at €400/yr (model uses the under-35 cap)',
      info: {
        title: 'PPR — Plano Poupança Reforma',
        body: `Long-term retirement plan (${gl('ppr')}), the headline tax-advantaged product in Portugal. Contributions get an <strong>${gl('irs')} credit of 20%</strong>. In law the cap falls with age — <strong>€400/yr (under 35), €350/yr (35–50), €300/yr (50+)</strong> — but the model applies the <strong>€400 under-35 cap at every age</strong>, so older users see a slightly generous credit. Withdrawals after age 60 (or 5+ years for retirement / unemployment / illness) taxed at <strong>8%</strong>; early withdrawals taxed at 21.5% plus repayment of past credits.`,
        link: 'https://www.cmvm.pt/',
        linkText: 'CMVM',
      },
      infoReturnRate: {
        title: 'PPR — expected annual return',
        body: 'PPR funds vary widely: conservative fixed-income PPRs <strong>2–4%</strong>, balanced PPRs <strong>4–6%</strong>, equity-heavy PPRs <strong>5–8%</strong>. Insurance-wrapped PPRs ("PPR-Seguros") often have higher fees than fund-based ones.',
      },
      infoWithdrawTax: {
        title: 'PPR — withdrawal tax',
        body: '<strong>8%</strong> on gains if withdrawn under qualifying conditions (age 60+, unemployment, severe illness, mortgage payment, or 5+ years to retirement). Non-qualifying early withdrawals taxed at the higher of <strong>21.5%</strong> or your marginal IRS rate, plus past credits must be repaid.',
      },
      infoContributionBenefits: {
        title: 'PPR — IRS credit',
        body: `<strong>20% ${gl('irs')} credit</strong> on contributions, capped at <strong>€400/yr</strong> under 35 (= €2 000/yr eligible), <strong>€350/yr</strong> ages 35–50, <strong>€300/yr</strong> 50+. The cap is <strong>shared with PPR-Seguros</strong>: the model splits the credit pro-rata across both rows. Defaults use the under-35 cap.`,
      },
    },
    {
      key: 'pprseguros',
      name: 'PPR-Seguros',
      shortName: 'PPR-Seg.',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 60,
      defaultReturnRate: 0.03,
      defaultFees: 0.018,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.07,
      factorMix: { equity: 0.2, bonds: 0.65, cash: 0.15 },
      note: 'Insurance-wrapped PPR with capital guarantee',
      info: {
        title: 'PPR-Seguros (insurance-wrapped PPR)',
        body: `Insurance variant of the ${gl('ppr')}, often marketed with a <strong>capital guarantee</strong> and a small annual minimum return. Same tax treatment as fund-PPRs (${gl('irs')} credit on contributions, 8% on withdrawals under qualifying conditions). Fees tend to be higher — check the TER before committing.`,
      },
      infoReturnRate: {
        title: 'PPR-Seguros — expected return',
        body: 'Guaranteed-rate PPR-Seguros pay <strong>0.5–2%</strong> baseline, plus a profit-sharing bonus that historically adds up to <strong>3–4%</strong> total. Read the contract for the guarantee mechanics.',
      },
      infoContributionBenefits: {
        title: 'PPR-Seguros — IRS credit (shared cap)',
        body: `<strong>Same 20% ${gl('irs')} credit</strong> as fund-PPRs, sharing the <strong>€400/yr cap</strong> (under 35). If you contribute to both PPR and PPR-Seguros the credit is split pro-rata across the two rows.`,
      },
    },
    {
      key: 'fundopensao',
      name: 'Fundo de pensões profissional',
      shortName: 'F. pensões',
      accent: '#4a6b8a',
      taxCategory: 'taxDeferred',
      defaultMonthly: 150,
      defaultReturnRate: 0.05,
      defaultFees: 0.008,
      defaultTaxRate: 0.08,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.55, bonds: 0.35, cash: 0.1 },
      note: 'Workplace fund; IRS credit shares PPR cap · employer match',
      info: {
        title: 'Fundo de pensões profissional',
        body: `Occupational pension fund sponsored by your employer (open or closed fund). Employee contributions can qualify for the same <strong>20% ${gl('irs')} credit</strong> as a ${gl('ppr')}, sharing the annual cap with PPR and PPR-Seguros rows. Withdrawals follow the same <strong>8%</strong> qualifying rate as PPRs. Employer contributions are modelled as an optional ${gl('employerMatch', 'match')}.`,
        link: 'https://www.cmvm.pt/',
        linkText: 'CMVM',
      },
      infoWithdrawTax: {
        title: 'Fundo de pensões — withdrawal tax',
        body: '<strong>8%</strong> on qualifying withdrawals (same conditions as PPR). Early or non-qualifying withdrawals taxed at <strong>21.5%</strong> or your marginal IRS rate, plus credit clawback.',
      },
      infoContributionBenefits: {
        title: 'Fundo de pensões — IRS credit (shared) & employer match',
        body: `Employee premiums share the <strong>€400/yr ${gl('irs')} credit cap</strong> with ${gl('ppr')} and PPR-Seguros (pro-rata split). Toggle <strong>${gl('employerMatch', 'employer match')}</strong> if your company contributes on top of your salary.`,
      },
    },
    brokerageProduct({
      key: 'brokerage',
      name: 'Brokerage (ações / ETFs)',
      defaultMonthly: 200,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.33,
      note: '28% on realised gains (or marginal IRS)',
      infoWithdrawTax: {
        title: 'Brokerage — withdrawal tax',
        body: `<strong>28% flat</strong> on realised capital gains and dividends, or your marginal ${gl('irs')} rate if you opt for ${gl('englobamento')}. Positions held <strong>more than 1 year</strong> may benefit from ${gl('englobamento')} at 50% of the gain. Gains on assets held <strong>less than 1 year</strong> are always taxed at your marginal rate if you're in the top brackets — check current rules.`,
      },
    }),
    {
      key: 'certificados',
      name: 'Certificados de Aforro',
      shortName: 'Cert. Aforro',
      accent: '#d9a441',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.025,
      defaultFees: 0,
      defaultTaxRate: 0.28,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.2, cash: 0.8 },
      note: 'State savings certificates, max €250k/holder',
      info: {
        title: 'Certificados de Aforro (state savings certificates)',
        body: 'State-issued retail savings product (série E) with a base rate indexed to <strong>Euribor 3M</strong>, plus a permanence bonus. Capped at <strong>€250 000</strong> per holder. Capital-guaranteed and very liquid (3-month notice). Interest taxed at the standard 28% withholding.',
        link: 'https://www.igcp.pt/',
        linkText: 'IGCP — Treasury',
      },
      infoReturnRate: {
        title: 'Certificados de Aforro — expected return',
        body: 'Base rate = Euribor 3M capped at 2.5% (série E), plus a permanence bonus of up to 1.75% from year 5 onwards. Recent yields: <strong>2.5–3.5%</strong>. Below pure brokerage but above bank deposits.',
      },
      infoWithdrawTax: {
        title: 'Certificados — withdrawal tax',
        body: '<strong>28%</strong> withholding on interest. Principal is never taxed.',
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
        body: '<strong>28%</strong> withholding on interest, deducted automatically by the bank. Principal is never taxed.',
      },
    }),
    {
      key: 'lifeinsurance',
      name: 'Seguro de vida',
      shortName: 'Seg. vida',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 40,
      defaultReturnRate: 0.025,
      defaultFees: 0.02,
      defaultTaxRate: 0.22,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      note: 'Reduced tax if held 5+ / 8+ years',
      info: {
        title: 'Seguro de vida (life insurance with savings)',
        body: 'Endowment / unit-linked life insurance. Tax on gains is reduced if held long enough: <strong>22.4%</strong> if 5+ years, <strong>11.2%</strong> if 8+ years (compared with 28% flat for shorter holding). Fees and surrender charges can be heavy — compare carefully with PPRs and brokerage.',
      },
      infoReturnRate: {
        title: 'Seguro de vida — expected return',
        body: 'Guaranteed portion <strong>1–3%</strong>; total return including bonuses rarely exceeds <strong>3–5%</strong> after fees.',
      },
      infoWithdrawTax: {
        title: 'Seguro de vida — withdrawal tax',
        body: 'Default <strong>22.4%</strong> (5+ year holding). Drops to <strong>11.2%</strong> if held 8+ years and the bulk of premiums are paid in the first half of the contract life.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForStatePt,
    employerMatches: [
      {
        productKey: 'fundopensao',
        defaultMatchRate: 0.05,
        maxMonthly: 250,
        enabledByDefault: false,
      },
    ],
    stateSubsidies: [
      {
        productKey: ['ppr', 'pprseguros', 'fundopensao'],
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 2_000,
          rate: 0.2,
          maxAnnualSubsidy: 400,
        },
      },
    ],
  },
}
