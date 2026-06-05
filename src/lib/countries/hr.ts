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

// Simplified Croatian payroll → net. Croatia adopted the euro on 2023-01-01.
// 2024 reform: progressive surtax (prirez) replaced by municipal income-tax
// rate, which varies; this uses the city of Zagreb 2025 schedule.
//   - Pension contributions (mirovinski doprinos): 20% of gross, paid by
//     employee. Of that, 15% to pillar I (state), 5% to pillar II (mandatory
//     funded). Health insurance 16.5% is paid by the employer on top — not from
//     gross — and is NOT modelled here.
//   - Personal allowance (osobni odbitak): €600/mo (raised from €560 in 2025)
//   - Income tax (Zagreb rates 2025): 23% up to €5 000/mo taxable, 35% above.
const HR_PENSION_RATE = 0.2
const HR_PERSONAL_ALLOWANCE = 600
const HR_LOWER_RATE = 0.23
const HR_UPPER_RATE = 0.35
const HR_BRACKET_CEILING = 5_000

function netSalaryHr(gross: number): number {
  if (gross <= 0) return 0
  const pension = gross * HR_PENSION_RATE
  const baseAfterPension = Math.max(0, gross - pension)
  const taxable = Math.max(0, baseAfterPension - HR_PERSONAL_ALLOWANCE)
  let tax: number
  if (taxable <= HR_BRACKET_CEILING) {
    tax = taxable * HR_LOWER_RATE
  } else {
    tax = HR_BRACKET_CEILING * HR_LOWER_RATE + (taxable - HR_BRACKET_CEILING) * HR_UPPER_RATE
  }
  return Math.max(0, gross - pension - tax)
}

// Stylised paušalni obrt — flat-rate self-employed regime up to €40 000/yr
// revenue. Tax is a flat % of revenue using statutory income brackets, plus a
// roughly fixed monthly social-security contribution.
const HR_PAUSAL_SS_MONTHLY = 200 // stylised minimum mandatory pension+health
const HR_PAUSAL_TAX_RATE = 0.08 // ~8.05% headline rate on assumed annual profit

function netSalaryHrPausal(gross: number): number {
  if (gross <= 0) return 0
  const tax = gross * HR_PAUSAL_TAX_RATE
  return Math.max(0, gross - HR_PAUSAL_SS_MONTHLY - tax)
}

/** Marginal HR personal income-tax rate on the next € of deductible income.
 * The personal allowance and 20% pension contribution are subtracted from gross
 * first; the resulting taxable income falls in the 23% or 35% band. */
export function pitMarginalRateHr(grossMonthly: number): number {
  if (grossMonthly <= 0) return 0
  const taxable = Math.max(0, grossMonthly * (1 - HR_PENSION_RATE) - HR_PERSONAL_ALLOWANCE)
  if (taxable <= 0) return 0
  return taxable <= HR_BRACKET_CEILING ? HR_LOWER_RATE : HR_UPPER_RATE
}

function pitMarginalForStateHr(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateHr(grossMonthly)
}

export const hr: CountryProfile = {
  id: 'hr',
  name: 'Croatia',
  flag: '🇭🇷',
  currency: EUR('hr-HR'),
  demographics: { currentAge: 25, retireAge: 65, lifeExpectancy: 78 },
  // Macro defaults: DZS average gross earnings 2024; HICP 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 1_820,
    necessaryExpensesMonthly: 750,
    statePensionMonthly: 550,
  },
  inflationAnnual: 0.025,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryHr,
  payrollBreakdownNote: `mandatory pension 20% (${gl('croatianPensionPillars')}) · ${gl('pit', 'income tax')} 23%/35% · ${gl('osobniOdbitak', 'osobni odbitak')} €600/mo`,
  contractor: {
    checkboxLabel: `Working as ${gl('pausalniObrt', 'paušalni obrt')} (self-employed)`,
    modes: [
      {
        key: 'pausal',
        label: 'Paušalni obrt (flat-rate craft, ≤ €40k/yr)',
        netSalary: netSalaryHrPausal,
        breakdownNote: `${gl('pausalniPorez')} ~8% · ${gl('stylisedSs')} ~€200/mo · revenue cap €40 000/yr`,
      },
    ],
  },
  statePensionLabel: 'State Pension',
  statePensionProvider: 'HZMO',
  statePensionProviderGloss: 'hzmo',
  livingStandardsMonthly: { modest: 750, middle: 1_250, comfortable: 1_700, ceiling: 2_300 },
  products: [
    {
      key: 'pillar3',
      name: '3rd pillar pension',
      nameGloss: 'hrPillar3',
      shortName: 'Pillar III',
      accent: '#c8553d',
      taxCategory: 'taxFree',
      defaultMonthly: 80,
      defaultReturnRate: 0.05,
      defaultFees: 0.008,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.5, bonds: 0.4, cash: 0.1 },
      note: '15% state bonus, max €99.54/yr',
      info: {
        title: 'Dobrovoljni mirovinski stup (3rd pillar)',
        body: `Voluntary funded pension (${gl('hrPillar3')}), regulated by ${gl('hanfa')}. The state adds a <strong>15% ${gl('stateBonus', 'bonus')}</strong> on contributions up to €663/yr, capped at <strong>€99.54/yr</strong>. Payouts from age 55 (lump sum up to 30%, the rest as periodic withdrawals). The lump-sum portion is tax-free; periodic withdrawals are tax-free up to a cap and taxed above it.`,
        link: 'https://www.hanfa.hr/potrosaci/financijske-usluge/mirovinski-sustav/dobrovoljno-mirovinsko-osiguranje/',
        linkText: 'HANFA — voluntary pension (3rd pillar)',
      },
      infoReturnRate: {
        title: '3rd pillar — expected return',
        body: 'Conservative / balanced funds <strong>3–5%</strong>; dynamic <strong>5–7%</strong>. Fees are regulated and lower than insurance products.',
      },
      infoWithdrawTax: {
        title: '3rd pillar — withdrawal tax',
        body: `Lump sum up to 30% tax-free; periodic withdrawals tax-free up to a ${gl('osobniOdbitak')} threshold and taxed at the standard ${gl('pit', 'income')} rate above it. Default <strong>0%</strong> here assumes a moderate periodic-withdrawal strategy.`,
      },
      infoContributionBenefits: {
        title: '3rd pillar — state bonus',
        body: `The state pays a <strong>15% ${gl('stateBonus', 'bonus')}</strong> on your contributions up to <strong>€663/yr</strong>, so the maximum subsidy is <strong>€99.54/yr</strong> (≈ €8.30/mo). Contributions above €663/yr still earn returns but no additional state co-pay. The ${gl('taxDeduction', 'income-tax deduction')} for 3rd-pillar premiums was abolished in the 2024 reform.`,
      },
    },
    {
      key: 'fond',
      name: 'UCITS fond',
      shortName: 'UCITS',
      accent: '#6b8e4e',
      taxCategory: 'taxable',
      defaultMonthly: 100,
      defaultReturnRate: 0.06,
      defaultFees: 0.015,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: `12% + ${gl('hrPrirez', 'municipal surtax')} on gains <2yr; 0% after 2yr`,
      info: {
        title: 'UCITS investment fund',
        body: `EU-regulated mutual funds (${gl('ucits')}) offered by Croatian asset managers (Erste, Raiffeisen, ZB Invest, …) or by EU brokers. Capital-gains tax of <strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong> applies if you sell within <strong>2 years</strong> of purchase (${gl('hrCgTwoYear')}). After 2 years gains are tax-free.`,
      },
      infoWithdrawTax: {
        title: 'UCITS fond — withdrawal tax',
        body: `<strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong> on gains realised within 2 years of purchase; <strong>0%</strong> on positions held 2+ years (${gl('hrCgTwoYear')}). Mirrors the equity-brokerage regime.`,
      },
    },
    brokerageProduct({
      key: 'brokerage',
      name: 'Brokerage (dionice / ETFs)',
      defaultMonthly: 150,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.25,
      note: `12% + ${gl('hrPrirez', 'municipal surtax')} on gains <2yr; 0% after 2yr`,
      info: {
        title: 'Brokerage (dionice / ETFs)',
        body: `Self-directed stock and ETF portfolio at a Croatian or EU broker. Capital-gains tax of <strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong> applies if you sell within <strong>2 years</strong> of purchase (${gl('hrCgTwoYear')}); after 2 years gains are tax-free. Dividends taxed separately at 12% + ${gl('hrPrirez', 'municipal surtax')}. No contribution cap or withdrawal age — the most flexible long-term bucket.`,
      },
      infoWithdrawTax: {
        title: 'Brokerage — withdrawal tax',
        body: `<strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong> on realised gains within 2 years of purchase; <strong>0%</strong> on positions held 2+ years (${gl('hrCgTwoYear')}). Dividends taxed separately at 12% + ${gl('hrPrirez', 'municipal surtax')}.`,
      },
    }),
    {
      key: 'lifeinsurance',
      name: 'Životno osiguranje',
      shortName: 'Život. os.',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 50,
      defaultReturnRate: 0.025,
      defaultFees: 0.02,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      note: 'Endowment life-insurance, fee-heavy',
      info: {
        title: 'Životno osiguranje (life insurance)',
        body: `Endowment-style life insurance with a savings component. Payouts at the end of the contract are tax-free up to cumulative premiums paid. Fees and surrender charges tend to be high — compare carefully with the ${gl('hrPillar3')} or a ${gl('ucits')}.`,
      },
      infoReturnRate: {
        title: 'Životno osiguranje — expected return',
        body: 'Guaranteed portion <strong>1.5–3%</strong>; total return including bonuses rarely exceeds <strong>3–4%</strong> after fees.',
      },
    },
    bankDepositsProduct({
      key: 'deposits',
      defaultMonthly: 60,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.1,
      note: `12% + ${gl('hrPrirez', 'municipal surtax')} on interest`,
      info: {
        title: 'Bank deposits',
        body: `Savings or term-deposit accounts at a licensed Croatian bank, covered by ${gl('hrOsiguranjeDepozita')} up to <strong>€100 000</strong> per institution. Interest taxed at <strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong>, withheld by the bank. Easy access and capital-safe; rates rarely beat inflation over decades — useful for the emergency buffer, not as a long-term retirement engine.`,
      },
      infoWithdrawTax: {
        title: 'Bank deposits — withdrawal tax',
        body: `<strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong> on interest, withheld by the bank. Principal is never taxed.`,
      },
    }),
    {
      key: 'bonds',
      name: 'Državne obveznice',
      shortName: 'Bonds',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 60,
      defaultReturnRate: 0.035,
      defaultFees: 0,
      defaultTaxRate: 0.12,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: `12% + ${gl('hrPrirez', 'municipal surtax')} on coupon`,
      info: {
        title: 'Državne obveznice (Croatian government bonds)',
        body: 'Croatian government debt issued by the Ministry of Finance. Retail-targeted issuances (since 2023) are popular for their above-deposit yields. Eurozone investment-grade exposure with a small spread over Bunds.',
        link: 'https://mfin.gov.hr/istaknute-teme/javni-dug/ponuda-obveznica-republike-hrvatske/3705',
        linkText: 'MFIN — retail government bond offers',
      },
      infoReturnRate: {
        title: 'Bonds — expected return',
        body: 'Recent retail issuances paid <strong>3–4%</strong>. Yields track ECB policy and the HR–Bund spread.',
      },
      infoWithdrawTax: {
        title: 'Bonds — withdrawal tax',
        body: `<strong>12% (+ ${gl('hrPrirez', 'municipal surtax')})</strong> on coupon interest. Capital gains on secondary-market sales follow the ${gl('hrCgTwoYear')}.`,
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForStateHr,
    stateSubsidies: [
      {
        productKey: 'pillar3',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 663.62,
          rate: 0.15,
          maxAnnualSubsidy: 99.54,
        },
      },
    ],
  },
}
