import { withoutState } from '../tax'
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
  nameKey: 'countries:de.name',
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
  payrollBreakdownNoteKey: 'countries:de.payrollBreakdownNote',
  contractor: {
    checkboxLabelKey: 'countries:de.contractor.checkboxLabel',
    modes: [
      {
        key: 'freiberufler',
        labelKey: 'countries:de.contractor.modes.freiberufler.label',
        netSalary: netSalaryDeFreiberufler,
        breakdownNote: { key: 'countries:de.contractor.modes.freiberufler.breakdownNote' },
      },
    ],
  },
  statePensionLabelKey: 'countries:de.statePensionLabel',
  statePensionLabelGloss: 'gesetzlicheRente',
  statePensionProviderKey: 'countries:de.statePensionProvider',
  statePensionProviderGloss: 'deutscheRentenversicherung',
  livingStandardsMonthly: { modest: 1_600, middle: 2_800, comfortable: 4_000, ceiling: 5_500 },
  products: [
    {
      key: 'bav',
      nameKey: 'countries:de.products.bav.name',
      nameGloss: 'bav',
      shortNameKey: 'countries:de.products.bav.shortName',
      accent: '#c8553d',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.045,
      defaultFees: 0.01, // bAV insurance products carry high admin loads
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.25,
      factorMix: { equity: 0.5, bonds: 0.4, cash: 0.1 },
      noteKey: 'countries:de.products.bav.note',
      info: {
        key: 'countries:de.products.bav.info',
        link: 'https://www.bmas.de/DE/Soziales/Rente-und-Altersvorsorge/Zusaetzliche-Altersvorsorge/zusaetzliche-altersvorsorge.html',
      },
      infoWithdrawTax: { key: 'countries:de.products.bav.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:de.products.bav.infoContributionBenefits' },
    },
    {
      key: 'riester',
      nameKey: 'countries:de.products.riester.name',
      nameGloss: 'riester',
      shortNameKey: 'countries:de.products.riester.shortName',
      accent: '#6b8e4e',
      taxCategory: 'taxDeferred',
      defaultMonthly: 100,
      defaultReturnRate: 0.035,
      defaultFees: 0.015, // Riester contracts notoriously fee-heavy
      defaultTaxRate: 0.25,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.25, bonds: 0.65, cash: 0.1 },
      noteKey: 'countries:de.products.riester.note',
      info: {
        key: 'countries:de.products.riester.info',
        link: 'https://www.bmas.de/DE/Soziales/Rente-und-Altersvorsorge/Zusaetzliche-Altersvorsorge/private-altersvorsorge-staatliche-foerderung-art.html',
      },
      infoReturnRate: { key: 'countries:de.products.riester.infoReturnRate' },
      infoWithdrawTax: { key: 'countries:de.products.riester.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:de.products.riester.infoContributionBenefits' },
    },
    {
      key: 'ruerup',
      nameKey: 'countries:de.products.ruerup.name',
      nameGloss: 'ruerup',
      shortNameKey: 'countries:de.products.ruerup.shortName',
      accent: '#4a6b8a',
      taxCategory: 'taxDeferred',
      defaultMonthly: 200,
      defaultReturnRate: 0.05,
      defaultFees: 0.012, // Rürup insurance wrapper fees
      defaultTaxRate: 0.3,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.6, bonds: 0.3, cash: 0.1 },
      noteKey: 'countries:de.products.ruerup.note',
      info: { key: 'countries:de.products.ruerup.info', link: 'https://www.bmf.de/' },
      infoWithdrawTax: { key: 'countries:de.products.ruerup.infoWithdrawTax' },
      infoContributionBenefits: { key: 'countries:de.products.ruerup.infoContributionBenefits' },
    },
    brokerageProduct({
      key: 'brokerage',
      accent: '#36a2b4', // --teal
      defaultMonthly: 250,
      defaultReturnRate: 0.07,
      defaultTaxRate: 0.18,
      defaultAllocationShare: 0.3,
      noteKey: 'countries:de.products.brokerage.note',
      infoWithdrawTax: { key: 'countries:de.products.brokerage.infoWithdrawTax' },
    }),
    bankDepositsProduct({
      key: 'tagesgeld',
      nameKey: 'countries:de.products.tagesgeld.name',
      nameGloss: 'tagesgeld',
      shortNameKey: 'countries:de.products.tagesgeld.shortName',
      defaultMonthly: 100,
      defaultReturnRate: 0.025,
      defaultTaxRate: 0.26,
      defaultAllocationShare: 0.15,
      noteKey: 'countries:de.products.tagesgeld.note',
      info: { key: 'countries:de.products.tagesgeld.info' },
      infoWithdrawTax: { key: 'countries:de.products.tagesgeld.infoWithdrawTax' },
    }),
    {
      key: 'bundesanleihen',
      nameKey: 'countries:de.products.bundesanleihen.name',
      shortNameKey: 'countries:de.products.bundesanleihen.shortName',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 80,
      defaultReturnRate: 0.03,
      defaultFees: 0,
      defaultTaxRate: 0.26,
      defaultAllocationShare: 0.1,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      noteKey: 'countries:de.products.bundesanleihen.note',
      info: {
        key: 'countries:de.products.bundesanleihen.info',
        link: 'https://www.deutsche-finanzagentur.de/',
      },
      infoReturnRate: { key: 'countries:de.products.bundesanleihen.infoReturnRate' },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: withoutState(pitMarginalRateDe),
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
