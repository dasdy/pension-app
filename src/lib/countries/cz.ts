import { gl } from '../glossary'
import type { AppState } from '../types'
import type { CountryProfile } from './types'

// Simplified Czech payroll → net; not statutory-complete. Tuned for UI defaults.
const SOCIAL_RATE = 0.071
const HEALTH_RATE = 0.045
// 23% rate applies above ≈ 36× the average wage per year (≈ 1 680 000 Kč/yr,
// i.e. 140 000 Kč/mo). One constant for both the employee and OSVČ regimes so
// the two payroll paths can't drift apart.
const INCOME_TAX_23_THRESHOLD_MONTHLY = 140_000
const INCOME_TAX_THRESHOLD = INCOME_TAX_23_THRESHOLD_MONTHLY
const INCOME_TAX_LOW = 0.15
const INCOME_TAX_HIGH = 0.23
const MONTHLY_TAX_CREDIT = 2_570

function netSalaryCz(gross: number): number {
  if (gross <= 0) return 0
  const si = gross * SOCIAL_RATE
  const hi = gross * HEALTH_RATE
  let tax: number
  if (gross <= INCOME_TAX_THRESHOLD) tax = gross * INCOME_TAX_LOW
  else
    tax = INCOME_TAX_THRESHOLD * INCOME_TAX_LOW + (gross - INCOME_TAX_THRESHOLD) * INCOME_TAX_HIGH
  tax = Math.max(0, tax - MONTHLY_TAX_CREDIT)
  return Math.max(0, gross - si - hi - tax)
}

// Stylised OSVČ regimes — not statutory-complete. Treats the salary input as
// monthly revenue (faktura). Paušální daň figures track the 2024–25 statutory
// monthly flat payments (income tax + social + health bundled). Bands are
// keyed off yearly revenue, so the active band is deduced from `salary × 12`.
const PAUSAL_BAND_1_MONTHLY = 8_716
const PAUSAL_BAND_2_MONTHLY = 16_745
const PAUSAL_BAND_3_MONTHLY = 27_139
const PAUSAL_BAND_1_YEARLY_CAP = 1_000_000
const PAUSAL_BAND_2_YEARLY_CAP = 1_500_000
const PAUSAL_BAND_3_YEARLY_CAP = 2_000_000
// Income-tax regime: 15% up to ≈ 1 680 000 Kč/yr revenue (≈ 36× average wage,
// 140 000 Kč/mo), 23% above — same statutory threshold as the employee path.
const OSVC_INCOME_TAX_MONTHLY_THRESHOLD = INCOME_TAX_23_THRESHOLD_MONTHLY

type PausalBandInfo =
  | { kind: 'band'; band: 1 | 2 | 3; flat: number; cap: number }
  | { kind: 'overflow' }

function pausalBandFor(grossMonthly: number): PausalBandInfo {
  const yearly = Math.max(0, grossMonthly) * 12
  if (yearly <= PAUSAL_BAND_1_YEARLY_CAP)
    return { kind: 'band', band: 1, flat: PAUSAL_BAND_1_MONTHLY, cap: PAUSAL_BAND_1_YEARLY_CAP }
  if (yearly <= PAUSAL_BAND_2_YEARLY_CAP)
    return { kind: 'band', band: 2, flat: PAUSAL_BAND_2_MONTHLY, cap: PAUSAL_BAND_2_YEARLY_CAP }
  if (yearly <= PAUSAL_BAND_3_YEARLY_CAP)
    return { kind: 'band', band: 3, flat: PAUSAL_BAND_3_MONTHLY, cap: PAUSAL_BAND_3_YEARLY_CAP }
  return { kind: 'overflow' }
}

function netOsvcIncomeTax(gross: number): number {
  if (gross <= 0) return 0
  const lowBand = Math.min(gross, OSVC_INCOME_TAX_MONTHLY_THRESHOLD)
  const highBand = Math.max(0, gross - OSVC_INCOME_TAX_MONTHLY_THRESHOLD)
  const tax = lowBand * 0.15 + highBand * 0.23
  return Math.max(0, gross - tax)
}

function netOsvcPausalAuto(gross: number): number {
  if (gross <= 0) return 0
  const info = pausalBandFor(gross)
  if (info.kind === 'overflow') return netOsvcIncomeTax(gross)
  return Math.max(0, gross - info.flat)
}

function pausalBreakdownNote(grossMonthly: number): string {
  const info = pausalBandFor(grossMonthly)
  if (info.kind === 'overflow') {
    return `⚠ revenue exceeds 2 000 000 Kč/yr — ${gl('pausal')} not available; income tax 15% / 23% applied`
  }
  const capLabel =
    info.cap === PAUSAL_BAND_1_YEARLY_CAP
      ? '1M Kč/yr'
      : info.cap === PAUSAL_BAND_2_YEARLY_CAP
        ? '1.5M Kč/yr'
        : '2M Kč/yr'
  return `${gl('pausal', 'paušální daň')} · band ${info.band} (revenue ≤ ${capLabel}) · flat ${info.flat.toLocaleString('cs-CZ')} Kč/mo`
}

/** Marginal PIT rate on the next Kč of deductible pension contributions. */
export function pitMarginalRateCz(grossMonthly: number): number {
  return grossMonthly <= INCOME_TAX_THRESHOLD ? INCOME_TAX_LOW : INCOME_TAX_HIGH
}

function pitMarginalForState(grossMonthly: number, state: AppState): number {
  void state
  return pitMarginalRateCz(grossMonthly)
}

export const cz: CountryProfile = {
  id: 'cz',
  name: 'Czech Republic',
  flag: '🇨🇿',
  currency: {
    code: 'CZK',
    symbol: 'Kč',
    symbolPosition: 'suffix',
    locale: 'cs-CZ',
  },
  demographics: { currentAge: 20, retireAge: 53, lifeExpectancy: 80 },
  // Macro defaults: CZSO average gross wage Q4 2025; CPI 2024–25; WHO life expectancy 2023.
  income: {
    grossSalaryMonthly: 52_000,
    necessaryExpensesMonthly: 20_000,
    statePensionMonthly: 21_000,
  },
  inflationAnnual: 0.024,
  inflationVolatility: { sigma: 0.018, persistence: 0.55 },
  retirementReturnAnnual: 0.03,
  netSalary: netSalaryCz,
  payrollBreakdownNote: `${gl('socialniPojisteni')} 7.1% · ${gl('zdravotniPojisteni')} 4.5% · ${gl('pit', 'income tax')} 15% − ${gl('danovyKredit', '2 570 Kč credit')}`,
  contractor: {
    checkboxLabel: `Working as ${gl('osvc')} (individual contractor)`,
    modes: [
      {
        key: 'pausal',
        label: 'OSVČ — paušální daň (auto-banded by yearly revenue)',
        netSalary: netOsvcPausalAuto,
        breakdownNote: pausalBreakdownNote,
      },
      {
        key: 'income-tax',
        label: 'OSVČ — income tax (15% / 23% above 1.7M/yr)',
        netSalary: netOsvcIncomeTax,
        breakdownNote: 'income tax 15% up to 1 700 000 Kč/yr revenue · 23% on the excess',
      },
    ],
  },
  statePensionLabel: 'důchod',
  statePensionLabelGloss: 'duchod',
  statePensionProvider: 'ČSSZ',
  statePensionProviderGloss: 'cssz',
  livingStandardsMonthly: { modest: 20_000, middle: 41_000, comfortable: 55_000, ceiling: 76_000 },
  products: [
    {
      key: 'stocks',
      name: 'Stocks (brokerage)',
      shortName: 'Stocks',
      accent: '#4a6b8a',
      taxCategory: 'taxable',
      defaultMonthly: 1800,
      defaultReturnRate: 0.07,
      defaultFees: 0.002, // passive global-equity ETF
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.35,
      factorMix: { equity: 1.0, bonds: 0.0, cash: 0.0 },
      note: '0% if held 3+ years',
      info: {
        title: 'Stocks / brokerage account',
        body: `Self-directed ETF or stock portfolio at a Czech or EU broker. <strong>0% capital-gains tax</strong> if positions are held 3+ years (${gl('casovyTest')}) or if you realise ≤100 000 Kč/year. No ${gl('taxDeduction', 'tax deduction')} on contributions, but the most flexible and historically highest-returning bucket.`,
        link: 'https://financnisprava.gov.cz/cs/financni-sprava/media-a-verejnost/tiskove-zpravy-gfr/tiskove-zpravy-2026/danove-novinky-pro-rok-2026',
        linkText: 'Finanční správa: 2026 tax changes',
      },
      infoReturnRate: {
        title: 'Stocks — expected annual return',
        body: 'Long-run nominal returns of <strong>6–9%</strong> for global equity index funds (≈ 5–7% real). Year-to-year swings of ±15–25% are normal — the average only shows up over 15+ year horizons.',
      },
      infoWithdrawTax: {
        title: 'Stocks — withdrawal tax',
        body: `<strong>0%</strong> if positions are held 3+ years (${gl('casovyTest')}) or if you realise ≤ <span class="num">100 000 Kč</span> of sales/year. Sell sooner above the limit → <strong>15%</strong> on the gain.`,
        link: 'https://financnisprava.gov.cz/cs/financni-sprava/media-a-verejnost/tiskove-zpravy-gfr/tiskove-zpravy-2026/danove-novinky-pro-rok-2026',
        linkText: 'Finanční správa: 2026 tax changes',
      },
    },
    {
      key: 'dip',
      name: 'DIP',
      nameGloss: 'dip',
      shortName: 'DIP',
      accent: '#c8553d',
      taxCategory: 'taxFree',
      defaultMonthly: 900,
      defaultReturnRate: 0.06,
      defaultFees: 0.008, // regulated DIP funds — typical TER
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.18,
      factorMix: { equity: 0.7, bonds: 0.25, cash: 0.05 },
      note: 'Deductible up to 48 000 Kč/yr (combined)',
      info: {
        title: 'DIP — Dlouhodobý investiční produkt',
        body: `Long-Term Investment Product introduced 2024. Contributions are ${gl('taxDeduction', 'tax-deductible')} up to <strong>48 000 Kč/yr</strong> (shared ${gl('cap')} with ${gl('dps')} + ${gl('zivotniPojisteni')} — the model allocates the cap across products). Employer can also contribute up to 50 000 Kč/yr tax-free (not modelled here). Locked until age 60 and held at least 10 years.`,
        link: 'https://cs.wikipedia.org/wiki/Dlouhodobý_investiční_produkt',
        linkText: 'Wikipedia (CS)',
      },
      infoReturnRate: {
        title: 'DIP — expected annual return',
        body: 'Depends on the fund you pick — typically <strong>4–7%</strong> for balanced or equity-tilted DIP funds. Choose conservative funds in your last decade before 60 to lock in gains.',
      },
      infoWithdrawTax: {
        title: 'DIP — withdrawal tax',
        body: '<strong>0%</strong> if held to age 60 AND for at least 10 years from the first deposit. Withdrawing earlier → past tax deductions must be repaid; no extra income tax on the gains themselves.',
      },
    },
    {
      key: 'dps',
      name: 'DPS (supplem. pension)',
      nameGloss: 'dps',
      shortName: 'DPS',
      accent: '#6b8e4e',
      taxCategory: 'taxFree',
      defaultMonthly: 700,
      defaultReturnRate: 0.04,
      defaultFees: 0.008, // statutory cap on DPS fund fees
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.14,
      factorMix: { equity: 0.25, bonds: 0.65, cash: 0.1 },
      note: 'State contrib. up to 340 Kč/mo · employer match optional',
      info: {
        title: 'DPS — Doplňkové penzijní spoření',
        body: `State-supported supplementary pension. Pay <strong>1 700–3 400 Kč/mo</strong> to capture the full ${gl('stateBonus', 'state bonus')} (up to 340 Kč/mo) — contributions above <strong>3 400 Kč/mo</strong> do not increase the state bonus. Your own premiums are ${gl('taxDeduction', 'tax-deductible')} up to the shared <strong>48 000 Kč/yr</strong> ${gl('cap')} with ${gl('dip')} and ${gl('zivotniPojisteni')}. Many employers add an ${gl('employerMatch', 'employer match')} (often 3–5% of gross salary) — enable it under this row. Withdraw from age 60.`,
        link: 'https://cs.wikipedia.org/wiki/Doplňkové_penzijní_spoření_v_Česku',
        linkText: 'Wikipedia (CS)',
      },
      infoReturnRate: {
        title: 'DPS — expected annual return',
        body: 'Conservative funds <strong>2–3%</strong>; balanced/dynamic DPS funds <strong>3–5%</strong>. Fees are regulated and lower than older "transformed" pension funds.',
      },
      infoWithdrawTax: {
        title: 'DPS — withdrawal tax',
        body: '<strong>0%</strong> on the lump sum at age 60+ with 10+ years of contributions. Early termination → forfeit all state contributions accumulated.',
      },
      infoContributionBenefits: {
        title: 'DPS — state bonus & employer match',
        body: `The ${gl('stateBonus', 'state bonus')} is <strong>20% of contributions between 1 700 and 3 400 Kč/mo</strong>, capped at 340 Kč/mo. Above 3 400 Kč/mo your own payment still counts toward the shared 48k ${gl('taxDeduction', 'deduction')} but the state co-pay stops increasing. Optional ${gl('employerMatch', 'employer match')} is modelled as a % of gross salary added to the pot.`,
      },
    },
    {
      key: 'savings',
      name: 'Stavební spoření',
      shortName: 'Stav. spoř',
      accent: '#d9a441',
      taxCategory: 'taxFree',
      defaultMonthly: 400,
      defaultReturnRate: 0.025,
      defaultFees: 0, // bank-administered, no fund TER
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.09,
      factorMix: { equity: 0.0, bonds: 0.3, cash: 0.7 },
      note: '5% subsidy on deposits up to 20 000 Kč/yr',
      info: {
        title: 'Stavební spoření',
        body: `${gl('stavebniSporeni', 'Building-savings account')}. Earn a <strong>5% ${gl('stateBonus', 'state subsidy')}</strong> on ${gl('eligibleDeposit', 'eligible deposits')} up to <strong>20 000 Kč/yr</strong> (max <strong>1 000 Kč/yr</strong> subsidy). Deposits above that cap still earn interest but get no extra state top-up. 6-year lock-in.`,
        link: 'https://www.stavebky.cz/statni-podpora-historie-vyvoje-podminek/',
        linkText: 'Stavebky.cz: historie podpory',
      },
      infoReturnRate: {
        title: 'Stavební spoření — expected return',
        body: 'Bank-set interest rate, typically <strong>2–3%</strong>. The 5% state subsidy on the first <span class="num">20 000 Kč</span>/yr effectively boosts the real return for small deposits.',
      },
      infoWithdrawTax: {
        title: 'Stavební spoření — withdrawal tax',
        body: '<strong>0%</strong> after the 6-year lock-in. Pulling out earlier forfeits the state subsidies but the interest itself is still tax-free.',
      },
    },
    {
      key: 'insurance',
      name: 'Životní pojištění',
      shortName: 'Život. poj',
      accent: '#8a6a9c',
      taxCategory: 'taxFree',
      defaultMonthly: 200,
      defaultReturnRate: 0.03,
      defaultFees: 0.02, // investment life-insurance wrappers are notoriously expensive
      defaultTaxRate: 0.0,
      defaultAllocationShare: 0.04,
      factorMix: { equity: 0.15, bonds: 0.7, cash: 0.15 },
      note: 'Deductible up to 48 000 Kč/yr (combined)',
      info: {
        title: 'Životní pojištění (investment life insurance)',
        body: `Life insurance with a savings/investment component. Premiums are ${gl('taxDeduction', 'tax-deductible')} up to <strong>48 000 Kč/yr</strong> (shared ${gl('cap')} with ${gl('dip')} + ${gl('dps')}). Withdrawals tax-free if held until age 60 + at least 5 years. Fees tend to be high — compare carefully with ${gl('dip')}.`,
      },
      infoReturnRate: {
        title: 'Životní pojištění — expected return',
        body: "Investment-life-insurance funds typically <strong>2–4%</strong> after fees. Watch out for entry loads and TER — quoted gross returns often don't match what lands in your account.",
      },
      infoWithdrawTax: {
        title: 'Životní pojištění — withdrawal tax',
        body: '<strong>0%</strong> if paid out at age 60+ AND the contract was active 5+ years. Cashing in early → past deductions must be repaid; gains may be taxed at 15%.',
      },
    },
    {
      key: 'bonds',
      name: 'Státní dluhopisy',
      shortName: 'Dluhopisy',
      accent: '#8a6a9c',
      taxCategory: 'taxable',
      defaultMonthly: 300,
      defaultReturnRate: 0.045,
      defaultFees: 0,
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.05,
      factorMix: { equity: 0.0, bonds: 0.95, cash: 0.05 },
      note: '15% tax on coupon; retail auctions via MFCR',
      info: {
        title: 'Státní dluhopisy (Czech government bonds)',
        body: 'Czech government debt sold at primary auctions and on the secondary market (ČNB/MFCR retail programme since 2023). Conventional and inflation-linked series. Lower risk than equities; coupon income is taxable.',
        link: 'https://www.mfcr.cz/cs/financni-trhy/dluhova-agenda/statni-dluhopisy',
        linkText: 'MFCR: státní dluhopisy',
      },
      infoReturnRate: {
        title: 'Státní dluhopisy — expected return',
        body: 'Recent retail issuances have offered <strong>4–6%</strong> nominal on medium maturities, tracking CNB policy rates. Inflation-linked tranches add CPI protection but quoted yields are harder to compare with a simple fixed rate.',
      },
      infoWithdrawTax: {
        title: 'Státní dluhopisy — withdrawal tax',
        body:
          '<strong>15%</strong> withholding on coupon interest. Capital gains on secondary-market sales follow the same rules as other securities (' +
          gl('casovyTest') +
          ' / annual exemption may apply) — not modelled separately here.',
      },
    },
    {
      key: 'deposits',
      name: 'Bank deposits',
      shortName: 'Deposits',
      accent: '#6b7280',
      taxCategory: 'taxable',
      defaultMonthly: 500,
      defaultReturnRate: 0.02,
      defaultFees: 0,
      defaultTaxRate: 0.15,
      defaultAllocationShare: 0.15,
      factorMix: { equity: 0.0, bonds: 0.0, cash: 1.0 },
      note: '15% tax on interest',
      info: {
        title: 'Bank deposits',
        body: 'Plain savings or term-deposit accounts. Interest is taxed at <strong>15%</strong> withholding. Liquid and capital-safe but typically yields at or below inflation — useful for the emergency buffer, not as a long-term retirement engine.',
      },
      infoReturnRate: {
        title: 'Bank deposits — expected return',
        body: 'Savings and term-deposit rates track the CNB base rate: <strong>0–4%</strong> nominal in normal times, almost always below inflation over long horizons.',
      },
      infoWithdrawTax: {
        title: 'Bank deposits — withdrawal tax',
        body: '<strong>15%</strong> withholding on interest, deducted automatically by the bank. The principal is never taxed — but inflation quietly chips away at it.',
      },
    },
  ],
  contributionBenefits: {
    marginalTaxRate: pitMarginalForState,
    taxDeductionPools: [
      {
        id: 'cz-pension-deduction',
        annualCap: 48_000,
        eligibleKeys: ['dip', 'dps', 'insurance'],
        allocation: 'proRata',
        inflationLinkedCap: true,
      },
    ],
    employerMatches: [
      {
        productKey: 'dps',
        defaultMatchRate: 0.03,
        enabledByDefault: false,
      },
    ],
    stateSubsidies: [
      {
        productKey: 'dps',
        kind: {
          type: 'dpsBand',
          minMonthly: 1700,
          maxBandMonthly: 1700,
          rate: 0.2,
          maxMonthlyBonus: 340,
        },
      },
      {
        productKey: 'savings',
        kind: {
          type: 'annualDeposit',
          maxEligibleDepositAnnual: 20_000,
          rate: 0.05,
          maxAnnualSubsidy: 1_000,
          inflationLinkedCaps: true,
        },
      },
    ],
  },
}
