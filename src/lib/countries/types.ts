import type { FactorMix } from '../factorModel'
import type { GlossaryTerm } from '../glossary'
import type { InfoContent } from '../info'
import type { TaxBracket } from '../tax'
import type { AppState } from '../types'

export interface CurrencyDef {
  /** ISO 4217 code, e.g. 'CZK', 'GBP' */
  code: string
  /** Display symbol, e.g. 'Kč', '£' */
  symbol: string
  /** Whether the symbol sits before or after the amount */
  symbolPosition: 'prefix' | 'suffix'
  /** BCP-47 locale used for `Intl.NumberFormat` grouping/decimal separators */
  locale: string
}

/**
 * High-level wrapper category used by the withdrawal-sequencing engine.
 * - `taxable`: ordinary brokerage / interest-bearing accounts.
 * - `taxDeferred`: contributions deducted up front, tax owed on withdrawal (401k, SIPP, Riester).
 * - `taxFree`: contributions taxed at source (or subsidised), withdrawals tax-free at term
 *    (Roth IRA, ISA, CZ DIP/DPS at age 60+).
 *
 * The "taxable → tax-deferred → tax-free" strategy drains buckets in that order so
 * tax shelters keep compounding as long as possible — the standard advisor heuristic.
 */
export type TaxCategory = 'taxable' | 'taxDeferred' | 'taxFree'

export interface ProductDef {
  /** Stable key used in `state.products[key]`. Unique within a country. */
  key: string
  /** Full display name (used in input labels) */
  name: string
  /**
   * Optional glossary term for the product name in the Assumptions narrative.
   * `name` stays plain text everywhere else (charts, input labels).
   */
  nameGloss?: GlossaryTerm
  /** Compact label (used in legends, pie slices, tables) */
  shortName: string
  /** Theme colour for charts */
  accent: string
  /**
   * Wrapper category for withdrawal-sequencing strategies. See `TaxCategory`.
   */
  taxCategory: TaxCategory
  /**
   * Optional override for the "tax-efficient" strategy ordering. Lower values
   * are drawn down first. When absent the strategy falls back to ascending
   * `defaultTaxRate`. Use this to break ties or to force e.g. a long-locked
   * wrapper to be drawn last regardless of its 0% withdrawal rate.
   *
   * No country profile currently sets this — the engine relies on the
   * `defaultTaxRate` fallback. It is a deliberate, live extension point:
   * consumed by `withdrawalGroups()` in `../drawdown.ts` and covered by
   * `calc.test.ts` ("explicit withdrawalPriority sorts ahead"). Keep it.
   */
  withdrawalPriority?: number
  /** Default monthly contribution shown on first load */
  defaultMonthly: number
  /** Default expected annual return (decimal). Interpreted as gross — fees are subtracted on top. */
  defaultReturnRate: number
  /**
   * Default annual fee / TER (decimal). Subtracted linearly from the gross
   * `defaultReturnRate` everywhere returns are used (accumulation, MC, drawdown).
   * Typical values: passive ETFs 0.001–0.0025, workplace pensions 0.005,
   * regulated 3rd-pillar funds 0.008, life-insurance wrappers 0.02.
   */
  defaultFees?: number
  /**
   * When 'fxBlended', the product can model foreign-currency return × UAH/USD drift.
   * Profile may set defaultAssetReturn and foreignCurrencyCode for labels.
   */
  returnModel?: 'simple' | 'fxBlended'
  /** Default foreign-currency asset return when returnModel is fxBlended. */
  defaultAssetReturn?: number
  /** ISO code for return labels, e.g. 'USD'. */
  foreignCurrencyCode?: string
  /** Default withdrawal/product tax (decimal) */
  defaultTaxRate: number
  /** Weight used when the investment-rate slider rescales contributions */
  defaultAllocationShare: number
  /** Short note shown beneath the input row */
  note: string
  /** Popover content for the product name */
  info: InfoContent
  /** Optional override for the return-rate popover (falls back to generic INFO.returnRate) */
  infoReturnRate?: InfoContent
  /** Optional override for the withdrawal-tax popover (falls back to generic INFO.withdrawTax) */
  infoWithdrawTax?: InfoContent
  /** Optional popover for contribution benefits (deduction, match, state subsidy caps) */
  infoContributionBenefits?: InfoContent
  /**
   * Optional factor exposure used by Monte Carlo. Weights need not sum to 1 —
   * `resolveFactorMix` normalises. When absent, a heuristic mix is derived from
   * `defaultReturnRate`. See `src/lib/factorModel.ts` for the model.
   */
  factorMix?: FactorMix
}

/**
 * Individual-contractor (self-employed) tax variant. When the user toggles IC
 * mode on, `calc.netSalary` routes through the selected mode's `netSalary`
 * instead of the country's default employee `netSalary`. The salary input is
 * then interpreted as monthly revenue/invoice rather than employee gross.
 */
export interface ContractorMode {
  /** Stable key, unique within a country (e.g. 'fop3', 'pausal-band-1'). */
  key: string
  /**
   * Dropdown label shown when IC is on (e.g. 'ФОП Group 3 (5%)'). Plain text —
   * it renders inside a native `<option>`, which strips markup, so no `gl()`.
   */
  label: string
  /** Pure: monthly revenue → monthly take-home under this regime. */
  netSalary: (gross: number) => number
  /**
   * Replaces `payrollBreakdownNote` under the Net widget when active. May be a
   * function of the current monthly gross — used by regimes whose effective
   * tier depends on revenue (e.g. CZ paušál auto-banded). Glossary-HTML string:
   * use `gl(term)` for jargon (rendered via `<GlossaryHtml>`), not raw HTML.
   */
  breakdownNote: string | ((grossMonthly: number) => string)
}

export type StateSubsidyKind =
  | {
      type: 'dpsBand'
      minMonthly: number
      maxBandMonthly: number
      rate: number
      maxMonthlyBonus: number
    }
  | {
      type: 'annualDeposit'
      maxEligibleDepositAnnual: number
      rate: number
      maxAnnualSubsidy: number
      inflationLinkedCaps?: boolean
    }
  | {
      /**
       * Marginal-rate gross-up modelling pension tax relief paid at source
       * (e.g. UK SIPP: £80 net → £100 in pot at basic rate). The bonus is
       * `monthly × marginal / (1 − marginal)`, using the country's
       * `marginalTaxRate(grossMonthly)` resolved at the user's salary.
       */
      type: 'pensionRelief'
      /** Optional annual contribution cap (e.g. UK annual allowance). */
      maxAnnualContribution?: number
      /**
       * Whether `maxAnnualContribution` is inflation-linked (scaled by
       * `capScale` in `contributionBenefits.ts`). No country sets this today —
       * the only `pensionRelief` user (UK SIPP) leaves its £60k allowance
       * frozen, matching the real annual allowance. Kept as the deliberate
       * parallel of the exercised `TaxDeductionPool.inflationLinkedCap` and
       * `annualDeposit.inflationLinkedCaps`, so all three cap-bearing subsidy
       * shapes support inflation-linking uniformly.
       */
      inflationLinkedCap?: boolean
    }

export interface StateSubsidyDef {
  /**
   * Product(s) the subsidy applies to. When an array is provided, the subsidy's
   * cap is treated as shared across the listed products: the bonus is computed
   * on the *sum* of contributions across the keys and apportioned pro-rata
   * back to each. Use for credits like the PT PPR cap (€400/yr shared between
   * PPR and PPR-Seguros).
   */
  productKey: string | string[]
  kind: StateSubsidyKind
}

export interface TaxDeductionPoolCapCtx {
  grossMonthly: number
  state: AppState
  capScale: number
}

export interface TaxDeductionPool {
  id: string
  /**
   * Annual contribution cap. May be a function for income-dependent caps
   * (e.g. NL lijfrente jaarruimte ≈ 13.3% of (gross − franchise)). When a
   * function is supplied, `inflationLinkedCap` is ignored — the function
   * receives `capScale` and is expected to apply scaling itself if relevant.
   */
  annualCap: number | ((ctx: TaxDeductionPoolCapCtx) => number)
  eligibleKeys: string[]
  allocation: 'proRata' | 'priority'
  inflationLinkedCap?: boolean
}

export interface EmployerMatchDef {
  productKey: string
  defaultMatchRate: number
  /**
   * Base the % applies to. Defaults to 'gross' (% of gross salary, the
   * mainstream case). 'employeeContribution' models a top-up tied to what the
   * employee puts in — e.g. the DE bAV mandatory 15% Arbeitgeberzuschuss on
   * the Entgeltumwandlung amount.
   */
  basis?: 'gross' | 'employeeContribution'
  maxMonthly?: number
  enabledByDefault?: boolean
}

export interface ContributionBenefitsProfile {
  taxDeductionPools?: TaxDeductionPool[]
  employerMatches?: EmployerMatchDef[]
  stateSubsidies?: StateSubsidyDef[]
  marginalTaxRate: (grossMonthly: number, state: AppState) => number // state for OSVČ / future use
  /**
   * After per-pool allocation, total deductible contributions across all pools are
   * scaled down pro-rata if they exceed this (e.g. ES €10 000 combined IRPF reduction).
   */
  maxTotalDeductibleAnnual?: number | ((ctx: TaxDeductionPoolCapCtx) => number)
  /** When `maxTotalDeductibleAnnual` is numeric, multiply by inflation scale if true. */
  maxTotalDeductibleInflationLinked?: boolean
  /**
   * Further cap: total deductible ≤ this fraction of annual net employment/economic
   * income (uses active payroll or contractor net at the simulated salary).
   */
  maxDeductibleFractionOfNetIncome?: number
}

export interface CountryProfile {
  /** Short, stable id used in URLs and localStorage (e.g. 'cz', 'uk') */
  id: string
  /** Display name for the country switcher */
  name: string
  /** Optional flag emoji for the switcher */
  flag?: string
  currency: CurrencyDef
  demographics: {
    currentAge: number
    retireAge: number
    lifeExpectancy: number
  }
  income: {
    grossSalaryMonthly: number
    necessaryExpensesMonthly: number
    statePensionMonthly: number
  }
  inflationAnnual: number
  /**
   * Optional AR(1) inflation parameters when `modelInflationVolatility` is on.
   * Monte Carlo draws stochastic paths; deterministic projections use a conservative
   * rate (μ + 0.5σ) from the same profile. When volatility is off, only μ applies.
   *
   *   infl_t = inflationAnnual + persistence · (infl_{t−1} − inflationAnnual) + ε,
   *   ε ~ N(0, sigma · √(1 − persistence²))
   *
   * so the unconditional std-dev of yearly inflation matches `sigma`. Pick values
   * that match the country's CPI history: low-vol economies ≈ 0.012–0.018, high-vol
   * (UA, AR, TR) ≈ 0.05+. `persistence` close to 1 makes shocks linger; 0 = white noise.
   */
  inflationVolatility?: {
    sigma: number
    persistence: number
  }
  retirementReturnAnnual: number
  /**
   * Optional progressive schedule for ordinary-income (`taxDeferred`) withdrawals,
   * with **annual** thresholds in today's money (a 0%-rate first band models the
   * personal allowance / standard deduction). When set, the drawdown engine taxes
   * each year's combined tax-deferred draws on this schedule (thresholds inflation-
   * indexed) instead of the flat per-product `taxRate`. When absent, withdrawals
   * use the flat per-product rate — unchanged behaviour. `taxable`/`taxFree`
   * products are unaffected either way. See `bracketTax` in `src/lib/tax.ts`.
   */
  retirementTaxBrackets?: readonly TaxBracket[]
  /** Pure payroll function: gross monthly → net monthly */
  netSalary: (gross: number) => number
  /**
   * Short description of how `netSalary` works (rendered under the Net widget
   * and in the Assumptions view). Glossary-HTML string: use `gl(term)` for
   * jargon (rendered via `<GlossaryHtml>`), not raw HTML.
   */
  payrollBreakdownNote: string
  /**
   * Optional note flagging that the payroll/tax model is pinned to one
   * sub-national jurisdiction even though the headline defaults look national
   * (e.g. US = California, CA = Ontario). Rendered as a caveat in the
   * Assumptions view when set. Plain text (no glossary HTML).
   */
  subnationalNote?: string
  /**
   * Optional country-specific caveat about how the tax *model* itself differs
   * from the real mechanism (beyond the general per-product blended-rate
   * simplification). Rendered as its own bullet in the Assumptions "Tax"
   * section when set. Use this when a country's real tax channel has no
   * equivalent in the engine — e.g. NL Box 3 is an annual wealth tax on an
   * assumed return that the model can only approximate as a flat withdrawal
   * tax. Glossary-HTML string: use `gl(term)` for jargon (rendered via
   * `<GlossaryHtml>`), not raw HTML.
   */
  taxModelNote?: string
  /**
   * Optional individual-contractor configuration. Countries without an IC
   * regime worth modelling leave this undefined — the checkbox is then
   * hidden entirely.
   */
  contractor?: {
    /**
     * Label next to the checkbox, e.g. 'Working as ФОП (individual contractor)'.
     * Glossary-HTML string (`gl(term)`), rendered via `<GlossaryHtml>`.
     */
    checkboxLabel: string
    /** Available IC sub-modes. First entry is the default when IC is flipped on. */
    modes: ContractorMode[]
  }
  /** Ordered list of products available in this country */
  products: ProductDef[]
  /** Net monthly bands for the living-standard gauge (today's currency) */
  livingStandardsMonthly: {
    modest: number
    middle: number
    comfortable: number
    ceiling: number
  }
  /** Label for the state-pension input row (e.g. 'důchod', 'State Pension') */
  statePensionLabel: string
  /** Optional glossary term for the program label (e.g. 'oas', 'duchod', 'socialSecurity') */
  statePensionLabelGloss?: GlossaryTerm
  /** Provider name for the state-pension info panel (e.g. 'ČSSZ', 'DWP') */
  statePensionProvider: string
  /** Optional glossary term for the provider/agency (e.g. 'cssz', 'dwp', 'svb') */
  statePensionProviderGloss?: GlossaryTerm
  /**
   * Optional rules for tax-deductible contributions, state subsidies, and employer
   * matches, driving the `contributionBenefits.ts` engine and the per-product UI notes.
   * Every shipped country sets this; absent it, products receive no state/employer top-up.
   */
  contributionBenefits?: ContributionBenefitsProfile
}
