import { gl } from '../glossary'
import { withoutState } from '../tax'
import {
  bankDepositsProduct,
  brokerageProduct,
  EU_INFLATION_VOLATILITY,
  EU_RETIREMENT_RETURN_DEFAULT,
  EUR,
} from './_eu'
import type { CountryProfile, TaxDeductionPoolCapCtx } from './types'

// Dutch payroll → net. Income tax + national insurance premiums are bundled in
// the "loonbelasting" up to the bracket-2 threshold; above that it's pure
// income tax. 2025 statutory rates and credit phase-outs:
//   - Bracket 1: 35.82% on first €38 441/yr (≈ €3 203/mo)
//   - Bracket 2: 37.48% up to €76 817/yr (≈ €6 401/mo)
//   - Bracket 3: 49.50% above
// Credits modelled as 2025 piecewise functions (vs the old flat €740/mo):
//   - Algemene heffingskorting: max €3 362/yr, tapers at 6.337% above €28 406
//   - Arbeidskorting: 4-segment ramp peaking at ~€5 599/yr around €43k,
//     tapering at 6.51% to zero by ~€129k. Not available to ZZP.
const NL_BRACKET_1 = 3_203
const NL_BRACKET_2 = 6_401
const NL_RATE_1 = 0.3582
const NL_RATE_2 = 0.3748
const NL_RATE_3 = 0.495

// Algemene heffingskorting 2025 (annual, recomputed monthly).
const NL_AHK_MAX_YEARLY = 3_362
const NL_AHK_TAPER_START_YEARLY = 28_406
const NL_AHK_TAPER_RATE = 0.06337

function algemeneHeffingskortingMonthly(grossMonthly: number): number {
  const yearly = Math.max(0, grossMonthly) * 12
  if (yearly <= NL_AHK_TAPER_START_YEARLY) return NL_AHK_MAX_YEARLY / 12
  const taper = (yearly - NL_AHK_TAPER_START_YEARLY) * NL_AHK_TAPER_RATE
  return Math.max(0, NL_AHK_MAX_YEARLY - taper) / 12
}

// Arbeidskorting 2025 (annual labour income → annual credit, then /12).
const NL_AK_KNOT_1 = 12_169 // 8.053% ramp up to here
const NL_AK_KNOT_2 = 26_288 // +30.030% ramp
const NL_AK_KNOT_3 = 43_071 // +2.258% ramp to peak
const NL_AK_TAPER_END = 129_078 // taper to zero
const NL_AK_RAMP_1 = 0.08053
const NL_AK_RAMP_2 = 0.3003
const NL_AK_RAMP_3 = 0.02258
const NL_AK_TAPER = 0.0651
const NL_AK_VALUE_1 = NL_AK_KNOT_1 * NL_AK_RAMP_1
const NL_AK_VALUE_2 = NL_AK_VALUE_1 + (NL_AK_KNOT_2 - NL_AK_KNOT_1) * NL_AK_RAMP_2
const NL_AK_PEAK = NL_AK_VALUE_2 + (NL_AK_KNOT_3 - NL_AK_KNOT_2) * NL_AK_RAMP_3

function arbeidskortingMonthly(labourMonthly: number): number {
  const yearly = Math.max(0, labourMonthly) * 12
  let credit: number
  if (yearly <= NL_AK_KNOT_1) credit = yearly * NL_AK_RAMP_1
  else if (yearly <= NL_AK_KNOT_2) credit = NL_AK_VALUE_1 + (yearly - NL_AK_KNOT_1) * NL_AK_RAMP_2
  else if (yearly <= NL_AK_KNOT_3) credit = NL_AK_VALUE_2 + (yearly - NL_AK_KNOT_2) * NL_AK_RAMP_3
  else if (yearly <= NL_AK_TAPER_END) credit = NL_AK_PEAK - (yearly - NL_AK_KNOT_3) * NL_AK_TAPER
  else credit = 0
  return Math.max(0, credit) / 12
}

function box1TaxMonthly(taxable: number): number {
  if (taxable <= NL_BRACKET_1) return taxable * NL_RATE_1
  if (taxable <= NL_BRACKET_2) {
    return NL_BRACKET_1 * NL_RATE_1 + (taxable - NL_BRACKET_1) * NL_RATE_2
  }
  return (
    NL_BRACKET_1 * NL_RATE_1 +
    (NL_BRACKET_2 - NL_BRACKET_1) * NL_RATE_2 +
    (taxable - NL_BRACKET_2) * NL_RATE_3
  )
}

function netSalaryNl(gross: number): number {
  if (gross <= 0) return 0
  const credits = algemeneHeffingskortingMonthly(gross) + arbeidskortingMonthly(gross)
  const tax = Math.max(0, box1TaxMonthly(gross) - credits)
  return Math.max(0, gross - tax)
}

// Stylised ZZP (self-employed) regime. Revenue is taken as monthly invoice.
// Approximations: zelfstandigenaftrek €2 470/yr deduction (≈ €206/mo);
// MKB-winstvrijstelling 12.7% of profit; Zvw 5.32% on profit up to ~€71k/yr.
// Then income-tax brackets above. Heffingskorting available; arbeidskorting
// not (it requires labour income, not winst uit onderneming).
const NL_ZZP_DEDUCTION_MONTHLY = 206
const NL_ZZP_MKB_VRIJSTELLING = 0.127
const NL_ZVW_RATE = 0.0532
const NL_ZVW_BASE_CAP_MONTHLY = 71_628 / 12

function netSalaryNlZzp(gross: number): number {
  if (gross <= 0) return 0
  const profit = Math.max(0, gross - NL_ZZP_DEDUCTION_MONTHLY)
  const zvw = Math.min(profit, NL_ZVW_BASE_CAP_MONTHLY) * NL_ZVW_RATE
  const taxable = profit * (1 - NL_ZZP_MKB_VRIJSTELLING)
  const tax = Math.max(0, box1TaxMonthly(taxable) - algemeneHeffingskortingMonthly(taxable))
  return Math.max(0, gross - zvw - tax)
}

/** Marginal box-1 rate on the next € of deductible contribution. */
export function pitMarginalRateNl(grossMonthly: number): number {
  if (grossMonthly <= NL_BRACKET_1) return NL_RATE_1
  if (grossMonthly <= NL_BRACKET_2) return NL_RATE_2
  return NL_RATE_3
}

// Stylised lijfrente jaarruimte: ~13.3% of (gross − AOW franchise), capped at
// the statutory max. The real formula also subtracts a "factor A" for existing
// workplace-pension build-up; that term is omitted here.
const NL_LIJFRENTE_FRANCHISE_ANNUAL = 17_545
const NL_LIJFRENTE_RATE = 0.133
const NL_LIJFRENTE_MAX_ANNUAL = 17_500

export function jaarruimteAnnual(ctx: TaxDeductionPoolCapCtx): number {
  const grossAnnual = Math.max(0, ctx.grossMonthly) * 12
  const base = NL_LIJFRENTE_RATE * Math.max(0, grossAnnual - NL_LIJFRENTE_FRANCHISE_ANNUAL)
  return Math.min(NL_LIJFRENTE_MAX_ANNUAL, base)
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
  payrollBreakdownNote: `${gl('ib')} + ${gl('niNl')} bundled 35.82% / 37.48% / 49.5% · ${gl('heffingskorting')} (max €280/mo) + ${gl('arbeidskorting')} (max €467/mo, both phase out)`,
  taxModelNote: `${gl('box3')} is an <strong>annual wealth tax</strong>: ~36% on a ${gl('fictiefRendement', 'fictief (assumed) return')} of your net assets above the ${gl('heffingsvrijVermogen', 'tax-free threshold')}, charged every year you hold the assets — not a tax on the eventual withdrawal. The engine has no annual-wealth-tax channel, so for brokerage, deposits and bonds it folds that lifetime drag into a <strong>flat withdrawal tax on the gross draw</strong> instead — a crude stand-in for the real per-year mechanics. The proposed ${gl('werkelijkRendement')} reform (taxing actual gains from 2027) is <strong>not</strong> reflected.`,
  contractor: {
    checkboxLabel: `Working as ${gl('zzp', 'ZZP')} (self-employed)`,
    modes: [
      {
        key: 'zzp',
        label: 'ZZP — eenmanszaak (self-employed)',
        netSalary: netSalaryNlZzp,
        breakdownNote: `${gl('eenmanszaak')} · ${gl('zelfstandigenaftrek')} €2 470/yr · ${gl('mkbWinstvrijstelling')} 12.7% · ${gl('zvw')} 5.32% · ${gl('ib')} brackets`,
      },
    ],
  },
  statePensionLabel: 'AOW',
  statePensionLabelGloss: 'aow',
  statePensionProvider: 'SVB',
  statePensionProviderGloss: 'svb',
  livingStandardsMonthly: { modest: 1_700, middle: 3_600, comfortable: 4_900, ceiling: 6_700 },
  products: [
    {
      key: 'workplace',
      name: 'Workplace pension (2nd pillar)',
      nameGloss: 'pensioenfonds',
      shortName: 'Workplace',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 300,
      defaultReturnRate: 0.05,
      defaultFees: 0.005,
      defaultTaxRate: 0.37,
      defaultAllocationShare: 0.3,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: 'Employer match (default 10% of gross, cap €250/mo)',
      info: {
        title: 'Workplace pension (pensioenfonds, 2nd pillar)',
        body: `Mandatory or sector-collective ${gl('pensioenfonds')} run by your employer (2nd pillar, on top of ${gl('aow')}). Contributions split between employee and employer; the ${gl('employerMatch', 'employer share')} is the headline benefit. Payouts are taxed as ${gl('ib', 'income')} at retirement.`,
      },
      infoWithdrawTax: {
        title: 'Workplace pension — withdrawal tax',
        body: `Payouts taxed as ${gl('ib', 'income')}, but pensioners drop into a lower-rate bracket (${gl('aow')} recipients skip the ${gl('aowPremie')} component of bracket 1). Blended assumption ~<strong>37%</strong>; adjust if you expect to be in the top bracket in retirement.`,
      },
      infoContributionBenefits: {
        title: 'Workplace pension — employer match',
        body: `Modelled as <strong>10% of gross capped at €250/mo</strong>, off by default — toggle on if your ${gl('employerMatch', 'employer scheme')} matches. Edit the % to fit your scheme. Note: this is a percentage of gross salary; if your employer matches your contribution 1:1, set % so that gross × % ≈ your contribution.`,
      },
    },
    {
      key: 'lijfrente',
      name: 'Lijfrente (3rd pillar)',
      nameGloss: 'lijfrente',
      shortName: 'Lijfrente',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.007,
      defaultTaxRate: 0.37,
      defaultAllocationShare: 0.2,
      factorMix: { equity: 0.5, bonds: 0.4, cash: 0.1 },
      note: `Deductible up to your ${gl('jaarruimte')}`,
      info: {
        title: 'Lijfrente (private annuity / 3rd pillar)',
        body: `Private retirement ${gl('annuity', 'annuity')} (${gl('lijfrente')}) used to top up the ${gl('aow')} and any workplace pension. Premiums are ${gl('taxDeduction', 'deductible')} up to your <strong>${gl('jaarruimte')}</strong> (a salary-based annual cap, ~13.3% of qualifying income minus existing pension build-up and ${gl('factorA')}). Locked until retirement age and paid out as an ${gl('annuity', 'annuity')} taxed as ${gl('ib', 'income')}.`,
        link: 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/werk_en_inkomen/lijfrente/',
        linkText: 'Belastingdienst: lijfrente',
      },
      infoWithdrawTax: {
        title: 'Lijfrente — withdrawal tax',
        body: `${gl('annuity', 'Annuity')} payouts taxed as ${gl('ib', 'income')} at retirement. Same blended ~<strong>37%</strong> assumption as the workplace pension.`,
      },
      infoContributionBenefits: {
        title: 'Lijfrente — jaarruimte deduction',
        body: `Premiums are ${gl('taxDeduction', 'deductible')} up to your <strong>${gl('jaarruimte')}</strong>, approximated here as <strong>13.3% × (gross − ${gl('aow')} franchise of €17 545/yr)</strong>, capped at the statutory annual max (~€17 500). The refund is computed at your ${gl('box1', 'Box 1')} ${gl('marginalRate', 'marginal rate')} and reinvested. The real formula also subtracts ${gl('factorA')} for any existing workplace-pension build-up — not modelled.`,
      },
    },
    brokerageProduct({
      key: 'brokerage',
      defaultMonthly: 250,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.25,
      note: `${gl('box3')}: tax on assumed return (~36%)`,
      info: {
        title: 'Brokerage (Box 3)',
        body: `Self-directed ETF / stock portfolio. Held in <strong>${gl('box3')}</strong> for tax: instead of taxing realised gains, the ${gl('belastingdienst')} applies a <strong>flat ~36% rate to an assumed return</strong> (${gl('fictiefRendement')}) on your assets above the ${gl('heffingsvrijVermogen')} (~€57 000 single). The ${gl('werkelijkRendement')} reform may replace this with actual-gain taxation from 2027.`,
        link: 'https://www.belastingdienst.nl/wps/wcm/connect/nl/box-3',
        linkText: 'Belastingdienst: Box 3',
      },
      infoWithdrawTax: {
        title: 'Brokerage — Box 3 tax',
        body: `In reality ${gl('box3')} is an <strong>annual</strong> tax: ~36% on an assumed return (${gl('fictiefRendement')}) of your net assets above the ${gl('heffingsvrijVermogen', 'threshold')}. The model has no annual-wealth-tax channel, so it <strong>approximates the lifetime drag as a flat ~36% on the gross retirement draw</strong> instead — a crude stand-in, not the real annual mechanics.`,
      },
    }),
    {
      key: 'lifeinsurance',
      name: 'Levensverzekering',
      shortName: 'Levensverz.',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 100,
      defaultReturnRate: 0.03,
      defaultFees: 0.02,
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      note: 'KEW / unit-linked, fee-heavy',
      info: {
        title: 'Levensverzekering (life insurance)',
        body: `Endowment / unit-linked life insurance with a savings component. Older ${gl('kew')} policies have favourable tax treatment if held long enough; newer policies sit in ${gl('box3')} like brokerage. Fees and commissions tend to be high — compare carefully with ${gl('lijfrente')}.`,
      },
      infoReturnRate: {
        title: 'Levensverzekering — expected return',
        body: "Unit-linked funds typically <strong>2–4%</strong> after fees. Watch out for entry loads and TER — quoted gross returns often don't match what lands in your account.",
      },
    },
    bankDepositsProduct({
      key: 'savings',
      defaultMonthly: 120,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.1,
      note: `${gl('box3')}: tax on assumed return`,
      info: {
        title: 'Bank deposits (Box 3)',
        body: `Savings or term-deposit accounts at a licensed Dutch bank, covered by the ${gl('depositogarantiestelsel')} up to <strong>€100 000</strong> per institution. Cash balances count toward ${gl('box3')} — taxed on ${gl('fictiefRendement')} above ${gl('heffingsvrijVermogen')}, not on actual interest. Useful for the emergency buffer; rarely beats inflation over decades.`,
      },
      infoWithdrawTax: {
        title: 'Bank deposits — Box 3 tax',
        body: `Cash savings are also in ${gl('box3')}, taxed annually at a lower assumed return than investments — real-world drag is typically a fraction of a percent of the balance per year. Like the brokerage row, the model can only apply a withdrawal tax, so it uses the same <strong>~36%</strong> on the gross draw as a simplification rather than the real annual ${gl('fictiefRendement')} mechanics.`,
      },
    }),
    {
      key: 'staatsobligaties',
      name: 'Staatsobligaties (gov. bonds)',
      shortName: 'Bonds',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.36,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: `${gl('box3')}: tax on assumed return`,
      info: {
        title: 'Staatsobligaties (Dutch government bonds)',
        body: `Dutch government bonds (DSL — Dutch State Loans) issued by the Agent of the Treasury. Long-duration eurozone investment-grade exposure. Held in ${gl('box3')} like brokerage.`,
        link: 'https://english.dsta.nl/',
        linkText: 'Dutch State Treasury Agency',
      },
      infoReturnRate: {
        title: 'Staatsobligaties — expected return',
        body: '10-year DSL yields track core eurozone rates — <strong>2–4%</strong> in recent years. Sensitive to ECB policy; can drop sharply when rates fall.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateNl),
    taxDeductionPools: [
      {
        id: 'nl-lijfrente-jaarruimte',
        annualCap: jaarruimteAnnual,
        eligibleKeys: ['lijfrente'],
        allocation: 'proRata',
      },
    ],
    employerMatches: [
      {
        productKey: 'workplace',
        defaultMatchRate: 0.1,
        maxMonthly: 250,
        enabledByDefault: false,
      },
    ],
  },
}
