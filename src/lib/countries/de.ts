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

// Simplified German payroll → net. Numbers tuned for 2025 UI defaults — not
// statutory-complete (no Lohnsteuerklasse modelling, Soli kicks in via a
// hard threshold instead of the Milderungszone, church tax ignored).
//
//   - Employee social contributions (Sozialabgaben):
//       Rentenversicherung   9.30% — capped at BBG-West €8 050/mo
//       Arbeitslosenversich. 1.30% — same cap
//       Krankenversicherung  ~8.55% (7.30% + 2.5%/2 Zusatzbeitrag) — capped at
//                                    BBG-KV €5 512.50/mo
//       Pflegeversicherung   ~2.30% (childless single; 1.80% if parent) — same KV cap
//   - Einkommensteuer (2025 statutory formula, yearly → /12 monthly):
//       y_1 = (E − 12 096)/10 000;  ESt = (932.30·y_1 + 1 400)·y_1   on €12 097–17 443
//       y_2 = (E − 17 443)/10 000;  ESt = (176.64·y_2 + 2 397)·y_2 + 1 015.13
//                                                                    on €17 444–68 480
//                                    ESt = 0.42·E − 10 911.92         on €68 481–277 825
//                                    ESt = 0.45·E − 19 246.67         above
//   - Solidaritätszuschlag: 5.5% of ESt when ESt > €19 950/yr (2025 single Freigrenze).

const DE_GRUNDFREIBETRAG_YEARLY = 12_096
const DE_KNOT_2_YEARLY = 17_443
const DE_KNOT_3_YEARLY = 68_480
const DE_KNOT_4_YEARLY = 277_825

// Social-insurance employee rates and ceilings.
const DE_RV_RATE = 0.093
const DE_AV_RATE = 0.013
const DE_KV_RATE = 0.0855
const DE_PV_RATE = 0.023
const DE_BBG_RV_MONTHLY = 8_050
const DE_BBG_KV_MONTHLY = 5_512.5

const DE_SOLI_FREIGRENZE_YEARLY = 19_950
const DE_SOLI_RATE = 0.055

/** 2025 Einkommensteuer (yearly taxable → yearly tax) per the official formula. */
function einkommensteuerYearly(taxableYearly: number): number {
  if (taxableYearly <= DE_GRUNDFREIBETRAG_YEARLY) return 0
  if (taxableYearly <= DE_KNOT_2_YEARLY) {
    const y = (taxableYearly - DE_GRUNDFREIBETRAG_YEARLY) / 10_000
    return (932.3 * y + 1_400) * y
  }
  if (taxableYearly <= DE_KNOT_3_YEARLY) {
    const z = (taxableYearly - DE_KNOT_2_YEARLY) / 10_000
    return (176.64 * z + 2_397) * z + 1_015.13
  }
  if (taxableYearly <= DE_KNOT_4_YEARLY) {
    return 0.42 * taxableYearly - 10_911.92
  }
  return 0.45 * taxableYearly - 19_246.67
}

/** Soli on top of ESt. Simplified: clean Freigrenze, no Milderungszone. */
function soliYearly(estYearly: number): number {
  if (estYearly <= DE_SOLI_FREIGRENZE_YEARLY) return 0
  return estYearly * DE_SOLI_RATE
}

function netSalaryDe(gross: number): number {
  if (gross <= 0) return 0
  const cappedRv = Math.min(gross, DE_BBG_RV_MONTHLY)
  const cappedKv = Math.min(gross, DE_BBG_KV_MONTHLY)
  const social = cappedRv * (DE_RV_RATE + DE_AV_RATE) + cappedKv * (DE_KV_RATE + DE_PV_RATE)
  const taxableYearly = Math.max(0, (gross - social) * 12)
  const est = einkommensteuerYearly(taxableYearly)
  const soli = soliYearly(est)
  const monthlyTax = (est + soli) / 12
  return Math.max(0, gross - social - monthlyTax)
}

// Stylised Freiberufler regime. Salary input is interpreted as monthly revenue.
// Approximations:
//   - 20% blanket business-expense lump (Betriebsausgabenpauschale-style stand-in)
//   - Private/voluntary health insurance ~15% of revenue, capped at KV ceiling
//   - No mandatory Rentenversicherung (liberal professions are free to opt in)
//   - ESt + Soli on (revenue − expenses − health)
const DE_FB_EXPENSE_RATE = 0.2
const DE_FB_HEALTH_RATE = 0.15

function netSalaryDeFreiberufler(gross: number): number {
  if (gross <= 0) return 0
  const expenses = gross * DE_FB_EXPENSE_RATE
  const health = Math.min(gross, DE_BBG_KV_MONTHLY) * DE_FB_HEALTH_RATE
  const profit = Math.max(0, gross - expenses - health)
  const est = einkommensteuerYearly(profit * 12)
  const soli = soliYearly(est)
  const monthlyTax = (est + soli) / 12
  return Math.max(0, gross - health - monthlyTax)
}

/** Marginal income-tax + Soli rate on the next € of deductible pension contribution.
 * The deduction reduces taxable income, so the relief is the slope dESt/dE at the
 * user's taxable yearly income, plus Soli on top when the ESt is above the
 * Freigrenze. Social-insurance savings (which apply to bAV up to 4% BBG) are
 * NOT included — the model handles those caps separately. */
export function pitMarginalRateDe(grossMonthly: number): number {
  if (grossMonthly <= 0) return 0
  const cappedRv = Math.min(grossMonthly, DE_BBG_RV_MONTHLY)
  const cappedKv = Math.min(grossMonthly, DE_BBG_KV_MONTHLY)
  const social = cappedRv * (DE_RV_RATE + DE_AV_RATE) + cappedKv * (DE_KV_RATE + DE_PV_RATE)
  const taxableYearly = Math.max(0, (grossMonthly - social) * 12)
  let estSlope: number
  if (taxableYearly <= DE_GRUNDFREIBETRAG_YEARLY) estSlope = 0
  else if (taxableYearly <= DE_KNOT_2_YEARLY) {
    const y = (taxableYearly - DE_GRUNDFREIBETRAG_YEARLY) / 10_000
    estSlope = (2 * 932.3 * y + 1_400) / 10_000
  } else if (taxableYearly <= DE_KNOT_3_YEARLY) {
    const z = (taxableYearly - DE_KNOT_2_YEARLY) / 10_000
    estSlope = (2 * 176.64 * z + 2_397) / 10_000
  } else if (taxableYearly <= DE_KNOT_4_YEARLY) estSlope = 0.42
  else estSlope = 0.45
  const est = einkommensteuerYearly(taxableYearly)
  const soliApplies = est > DE_SOLI_FREIGRENZE_YEARLY
  return estSlope * (soliApplies ? 1 + DE_SOLI_RATE : 1)
}

function pitMarginalForStateDe(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateDe(grossMonthly)
}

// bAV cap: 4% of BBG-West yields full ESt + SI exemption on Entgeltumwandlung.
// The 4–8% slice gets ESt-exempt only — not modelled separately; users hitting
// that range still see the 4% pool's refund as a conservative lower bound.
const DE_BAV_POOL_ANNUAL = 0.04 * DE_BBG_RV_MONTHLY * 12
// Riester Sonderausgaben cap: €2 100/yr (incl. Zulagen).
const DE_RIESTER_POOL_ANNUAL = 2_100
// Basisrente (Rürup) cap: €29 344/yr single (2025).
const DE_RUERUP_POOL_ANNUAL = 29_344
// Riester Grundzulage 2025: €175/yr, paid in full when contributions ≥ €175/yr;
// scales down pro-rata below that (rough stand-in for the 4%-of-prior-income rule).
const DE_RIESTER_ZULAGE_ANNUAL = 175

export const de: CountryProfile = {
  id: 'de',
  name: 'Germany',
  flag: '🇩🇪',
  currency: EUR('de-DE'),
  demographics: { currentAge: 25, retireAge: 67, lifeExpectancy: 82 },
  // Macro defaults: Destatis Verdienste April 2025 average gross full-time wage
  // (€4 784/mo, rounded); Destatis 2025 annual HICP +2.2%; UN World Population
  // Prospects 2024 projection for Germany 2025 (~82 yr); Deutsche
  // Rentenversicherung average total Altersrente net as of 1 July 2025 (€1 289).
  income: {
    grossSalaryMonthly: 4_800,
    necessaryExpensesMonthly: 1_600,
    statePensionMonthly: 1_300,
  },
  inflationAnnual: 0.022,
  inflationVolatility: EU_INFLATION_VOLATILITY,
  retirementReturnAnnual: EU_RETIREMENT_RETURN_DEFAULT,
  netSalary: netSalaryDe,
  payrollBreakdownNote: `${gl('gkv')} ~8.55% + ${gl('pflegeversicherung')} ~2.30% (capped at €5 512/mo) · ${gl('rv')} 9.30% + ${gl('av')} 1.30% (capped at €8 050/mo) · ${gl('est')} progressive formula (${gl('grundfreibetrag')} €12 096/yr) · ${gl('soli')} 5.5% above €19 950/yr ESt`,
  contractor: {
    checkboxLabel: `Working as ${gl('freiberufler')} (self-employed)`,
    modes: [
      {
        key: 'freiberufler',
        label: 'Freiberufler — liberal profession',
        netSalary: netSalaryDeFreiberufler,
        breakdownNote: `${gl('freiberufler')} · 20% expense lump · private/voluntary ${gl('gkv')} ~15% (capped) · ${gl('est')} brackets + ${gl('soli')}`,
      },
    ],
  },
  statePensionLabel: 'Gesetzliche Rente',
  statePensionLabelGloss: 'gesetzlicheRente',
  statePensionProvider: 'Deutsche Rentenversicherung',
  statePensionProviderGloss: 'deutscheRentenversicherung',
  livingStandardsMonthly: { modest: 1_600, middle: 2_800, comfortable: 4_000, ceiling: 5_500 },
  products: [
    {
      key: 'bav',
      name: 'Betriebliche Altersvorsorge (bAV)',
      nameGloss: 'bav',
      shortName: 'bAV',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.045,
      defaultFees: 0.01, // bAV insurance products carry high admin loads
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.25,
      factorMix: { equity: 0.5, bonds: 0.4, cash: 0.1 },
      note: 'Employer top-up 15% (mandatory on Entgeltumwandlung)',
      info: {
        title: 'Betriebliche Altersvorsorge (occupational pension, 2nd pillar)',
        body: `Workplace ${gl('bav')} funded via <strong>${gl('entgeltumwandlung')}</strong> (salary conversion): contributions come out of pre-tax salary and skip social-insurance contributions up to 4% of the ${gl('bbg')}. Since 2019 the employer must add a <strong>15% ${gl('employerMatch', 'top-up')}</strong> on the converted amount. Payouts in retirement are taxed as income and pay full ${gl('gkv')}/${gl('pflegeversicherung')} contributions — the so-called <strong>${gl('doppelteVerbeitragung')}</strong> that has made bAV less attractive than headline numbers suggest.`,
        link: 'https://www.bmas.de/DE/Soziales/Rente-und-Altersvorsorge/Zusaetzliche-Altersvorsorge/zusaetzliche-altersvorsorge.html',
        linkText: 'BMAS — Zusätzliche Altersvorsorge',
      },
      infoWithdrawTax: {
        title: 'bAV — withdrawal tax',
        body: `Payouts taxed as ordinary income (pensioner bracket) and subject to full ${gl('gkv')} + ${gl('pflegeversicherung')} contributions. Blended assumption <strong>~30%</strong>; the KV/PV drag alone is ~11% on top.`,
      },
      infoContributionBenefits: {
        title: 'bAV — employer top-up + tax pool',
        body: `Two stacked benefits. <strong>Mandatory 15% ${gl('employerMatch', 'Arbeitgeberzuschuss')}</strong> on your ${gl('entgeltumwandlung')} amount (since 2019, on by default). Contributions up to <strong>4% of the BBG-West (~€3 864/yr)</strong> are <strong>${gl('est')} + SI exempt</strong>; modelled as a ${gl('taxDeduction', 'deduction pool')} that adds a ${gl('marginalRate', 'marginal-rate')} refund. The 4–8% slice gets ${gl('est')}-exempt only — not modelled separately, so the refund is a conservative floor.`,
      },
    },
    {
      key: 'riester',
      name: 'Riester-Rente',
      nameGloss: 'riester',
      shortName: 'Riester',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 100,
      defaultReturnRate: 0.035,
      defaultFees: 0.015, // Riester contracts notoriously fee-heavy
      defaultTaxRate: 0.25,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.25, bonds: 0.65, cash: 0.1 },
      note: 'Grundzulage €175/yr + €300/yr per child',
      info: {
        title: 'Riester-Rente (state-subsidised private pension)',
        body: `Private ${gl('riester')} contract with ${gl('stateBonus', 'state subsidies')} aimed at employees with statutory-pension coverage. <strong>${gl('grundzulage')} €175/yr</strong> + <strong>${gl('kinderzulage')} €300/yr per child</strong> (born from 2008), plus contributions deductible up to <strong>€2 100/yr</strong> (${gl('sonderausgaben')}). Requires you to contribute at least 4% of the prior year's gross income (incl. ${gl('zulagen')}) to get the full subsidy. Payouts taxed as income (${gl('nachgelagerteBesteuerung')}); maximum 30% lump sum at retirement.`,
        link: 'https://www.bmas.de/DE/Soziales/Rente-und-Altersvorsorge/Zusaetzliche-Altersvorsorge/private-altersvorsorge-staatliche-foerderung-art.html',
        linkText: 'BMAS — Riester-Rente',
      },
      infoReturnRate: {
        title: 'Riester — expected return',
        body: 'Headline returns are dragged down by guarantee costs and provider fees — typical net returns <strong>2–4%</strong>. Subsidies and tax deductibility are the bigger draw than the underlying investment.',
      },
      infoWithdrawTax: {
        title: 'Riester — withdrawal tax',
        body: 'Annuity payouts taxed as ordinary income, but pensioners usually drop into a lower bracket. Blended assumption <strong>~25%</strong>.',
      },
      infoContributionBenefits: {
        title: 'Riester — Grundzulage + Sonderausgaben',
        body: `<strong>${gl('grundzulage')} €175/yr</strong> paid in full when annual contributions reach €175 (scales down below that — stand-in for the 4%-of-prior-income requirement). On top, contributions are deductible as <strong>${gl('sonderausgaben')} up to €2 100/yr</strong>; the refund at your marginal rate is added back into the pot. ${gl('kinderzulage')} (€300/yr per child born 2008+) not modelled.`,
      },
    },
    {
      key: 'ruerup',
      name: 'Basisrente (Rürup)',
      nameGloss: 'ruerup',
      shortName: 'Rürup',
      accent: '#4a6b8a',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.012, // Rürup insurance wrapper fees
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      note: 'Deductible up to ~€29 344/yr (2025)',
      info: {
        title: 'Basisrente / Rürup-Rente',
        body: `Tax-deductible private ${gl('annuity', 'annuity')} (${gl('ruerup', 'Rürup')}) targeted at <strong>self-employed</strong> workers who lack the bAV/Riester options. Contributions are deductible as ${gl('sonderausgaben')} up to ~<strong>€29 344/yr</strong> (single, 2025). Strict rules: paid as a lifetime ${gl('annuity', 'annuity')} from age 62, no lump sum, not transferable, not inheritable except to surviving spouses/children. Payouts taxed as income; the taxable share rises each cohort year (100% from cohort 2058).`,
        link: 'https://www.bmf.de/',
        linkText: 'BMF — Altersvorsorgeprodukte',
      },
      infoWithdrawTax: {
        title: 'Basisrente — withdrawal tax',
        body: 'Annuity payouts taxed as ordinary income at the pensioner bracket. Blended assumption <strong>~30%</strong>.',
      },
      infoContributionBenefits: {
        title: 'Basisrente — Sonderausgaben deduction',
        body: `Premiums deductible as ${gl('sonderausgaben')} up to <strong>€29 344/yr</strong> (single, 2025). The refund is computed at your ${gl('marginalRate', 'marginal income-tax rate')} and reinvested into the pot. The deduction is fully phased in for 2025 (100% of premium counts).`,
      },
    },
    brokerageProduct({
      key: 'brokerage',
      defaultMonthly: 250,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.18,
      defaultAllocationShare: 0.3,
      note: `${gl('abgeltungsteuer')} 25% (+ ${gl('soli')}) · ETF ${gl('teilfreistellung')} 30%`,
      infoWithdrawTax: {
        title: 'Brokerage — Abgeltungsteuer',
        body: `Realised capital gains and dividends taxed at the flat <strong>${gl('abgeltungsteuer')} 25%</strong> plus 5.5% ${gl('soli')} ≈ <strong>26.375%</strong> effective. Equity ETFs get a <strong>30% ${gl('teilfreistellung')}</strong> (30% of gains exempt) so the effective rate drops to ~18.5%. €1 000/yr ${gl('sparerpauschbetrag')} exempts the first €1 000 of investment income each year.`,
      },
    }),
    bankDepositsProduct({
      key: 'tagesgeld',
      name: 'Tagesgeld / Festgeld',
      nameGloss: 'tagesgeld',
      shortName: 'Tagesgeld',
      defaultMonthly: 100,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.26,
      defaultAllocationShare: 0.15,
      note: `${gl('abgeltungsteuer')} 25% + ${gl('soli')} on interest`,
      info: {
        title: 'Tagesgeld / Festgeld (Abgeltungsteuer)',
        body: `${gl('tagesgeld')} or ${gl('festgeld')} at a German bank, covered by ${gl('einlagensicherung')} up to <strong>€100 000</strong> per institution. Interest is taxed under the ${gl('abgeltungsteuer')} (25% + ${gl('soli')} ≈ 26.375%), with the ${gl('sparerpauschbetrag')} applied across all capital income.`,
      },
      infoWithdrawTax: {
        title: 'Tagesgeld — Abgeltungsteuer',
        body: `Interest taxed at <strong>25% + 5.5% ${gl('soli')} ≈ 26.375%</strong>, withheld at source by the bank. €1 000/yr ${gl('sparerpauschbetrag')} applies across all capital income.`,
      },
    }),
    {
      key: 'bundesanleihen',
      name: 'Bundesanleihen (gov. bonds)',
      shortName: 'Bonds',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.26,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: `${gl('abgeltungsteuer')} 25% + ${gl('soli')} on coupon`,
      info: {
        title: 'Bundesanleihen (German government bonds)',
        body: `Bunds issued by the Finanzagentur — the core long-duration eurozone investment-grade benchmark. Available via brokerage; coupons and realised gains fall under the ${gl('abgeltungsteuer')}.`,
        link: 'https://www.deutsche-finanzagentur.de/',
        linkText: 'Deutsche Finanzagentur',
      },
      infoReturnRate: {
        title: 'Bundesanleihen — expected return',
        body: '10-year Bund yields anchor the eurozone curve — <strong>2–3.5%</strong> in recent years. Sensitive to ECB policy; capital values fall when rates rise.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForStateDe,
    taxDeductionPools: [
      {
        id: 'de-bav-4pct-bbg',
        annualCap: DE_BAV_POOL_ANNUAL,
        eligibleKeys: ['bav'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
      {
        id: 'de-riester-sonderausgaben',
        annualCap: DE_RIESTER_POOL_ANNUAL,
        eligibleKeys: ['riester'],
        allocation: 'proRata',
      },
      {
        id: 'de-ruerup-sonderausgaben',
        annualCap: DE_RUERUP_POOL_ANNUAL,
        eligibleKeys: ['ruerup'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    stateSubsidies: [
      {
        productKey: 'riester',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: DE_RIESTER_ZULAGE_ANNUAL,
          rate: 1,
          maxAnnualSubsidy: DE_RIESTER_ZULAGE_ANNUAL,
        },
      },
    ],
    employerMatches: [
      {
        productKey: 'bav',
        defaultMatchRate: 0.15,
        basis: 'employeeContribution',
        enabledByDefault: true,
      },
    ],
  },
}
