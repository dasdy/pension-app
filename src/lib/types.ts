/**
 * Product keys are plain strings — the set varies per country, so we don't
 * enforce a union here. Each country's profile (see `lib/countries/`) is the
 * source of truth for which keys are valid in a given `AppState`.
 */
export type ProductKey = string

export type ReturnModel = 'simple' | 'fxBlended'

export interface ProductConfig {
  monthly: number
  /** Money already in this product today (nominal, seeded at y=0). */
  initialBalance: number
  /** Used when returnModel is 'simple'; also kept as fallback when switching modes. */
  returnRate: number
  returnModel: ReturnModel
  /** Foreign-currency asset return (fxBlended mode). */
  assetReturn: number
  /** When true, UAH/USD drift follows state.inflation. */
  fxDriftLinked: boolean
  /** Custom UAH/USD drift when fxDriftLinked is false (positive = hryvnia weakens). */
  fxDrift: number
  taxRate: number
  /**
   * Annual fees / TER (decimal). Subtracted from the gross `returnRate` (and from the
   * FX-blended return) in `effectiveReturnRate`. Defaults to the product's `defaultFees`.
   */
  feesAnnual: number
  note: string
}

export type CrisisType = 'mild' | 'severe' | 'dotcom' | 'stagflation' | 'covid'

export interface McCrisis {
  enabled: boolean
  type: CrisisType
  age: number
}

export type TornadoMode = 'portfolio' | 'pension'

export type FiTargetMode = 'lifestyle' | 'lean'

/**
 * Order in which products are drained during retirement.
 * - `proRata`: classic engine behaviour — every product gives up the same share each month.
 * - `taxableFirst`: drain `taxable` wrappers, then `taxDeferred`, then `taxFree` last
 *    (the standard advisor heuristic — keep tax shelters compounding the longest).
 * - `taxEfficient`: drain the lowest-withdrawal-tax products first (lets the high-tax
 *    products keep growing, minimising tax paid on each given gross draw).
 */
export type WithdrawalStrategy = 'proRata' | 'taxableFirst' | 'taxEfficient'

/**
 * How the retirement draw is *sized* — distinct from `WithdrawalStrategy`, which
 * decides *which product* the draw comes from.
 * - `amortized`: solve a real-constant PMT so the pot depletes exactly at `lifeExp`
 *    (the engine default; the monthly figure is whatever fully spends the pot).
 * - `fixedRate`: draw a fixed % of the at-retirement pot in year one, then hold that
 *    real amount constant for life (the "4% rule"). May deplete early or leave a bequest.
 */
export type WithdrawalMode = 'amortized' | 'fixedRate'

/**
 * How the planning horizon (`lifeExp`) is chosen.
 * - `custom`: the user typed an age directly — `lifeExp` is left exactly as entered.
 * - `median` | `p75` | `p90` | `p95`: `lifeExp` is *derived* from a longevity
 *   percentile (the age only 50% / 25% / 10% / 5% of a cohort outlive), via the
 *   one-parameter Gompertz model in `lib/longevity.ts`, anchored on the active
 *   country's median life-expectancy and the user's current age. Picking a higher
 *   percentile pushes the horizon out so the plan isn't outlived ~50% of the time.
 */
export type LongevityMode = 'custom' | 'median' | 'p75' | 'p90' | 'p95'

export interface EmployerMatchConfig {
  enabled: boolean
  /** Share applied to the basis declared by the country profile's `EmployerMatchDef.basis` (gross salary by default, or employee contribution). E.g. 0.03 = 3%. */
  matchRate: number
}

export interface AppState {
  /** Active country profile (see `lib/countries/`). Drives products, payroll, currency, copy. */
  countryId: string
  currentAge: number
  retireAge: number
  lifeExp: number
  /**
   * How `lifeExp` was chosen — see `LongevityMode`. When a percentile mode is
   * active, `lifeExp` is kept in sync with the derived age (re-derived when
   * `currentAge`/country change); a manual `lifeExp` edit flips this to `custom`.
   */
  longevityMode: LongevityMode
  salary: number
  /** Display preference for the salary input — internal value is always monthly. */
  salaryMode: 'monthly' | 'yearly'
  necessaryExpenses: number
  inflation: number
  retirementReturn: number
  realMode: boolean
  statePension: number
  scaleContributionsWithInflation: boolean
  scaleSalaryWithInflation: boolean
  /**
   * When true: Monte Carlo uses AR(1) inflation σ/ρ; deterministic projections use
   * a conservative rate (μ + 0.5σ). When false: fixed slider rate everywhere; MC σ = 0.
   */
  modelInflationVolatility: boolean
  /**
   * Active individual-contractor mode key (matches a key in the country's
   * `contractor.modes`). `null` means "employed" — the country's default
   * payroll function is used.
   */
  contractorMode: string | null
  mcCrisis: McCrisis
  tornadoMode: TornadoMode
  fiTargetMode: FiTargetMode
  /**
   * Custom goal-seek target monthly income (today's money). `null` means "use the
   * default" — the current lifestyle/lean spend derived from `fiTargetMode`.
   */
  goalSeekTargetOverride: number | null
  /** Drawdown sequencing (which product) — see `WithdrawalStrategy`. */
  withdrawalStrategy: WithdrawalStrategy
  /** Drawdown sizing (how much) — see `WithdrawalMode`. */
  withdrawalMode: WithdrawalMode
  /** Fixed withdrawal rate (decimal, e.g. 0.04) — used only when `withdrawalMode === 'fixedRate'`. */
  withdrawalRate: number
  products: Record<ProductKey, ProductConfig>
  /**
   * Per-product employer match settings (countries with `contributionBenefits`
   * define which keys are available).
   */
  employerMatches: Record<ProductKey, EmployerMatchConfig>
}

export interface SeriesPoint {
  year: number
  age: number
  phase: 'accumulation' | 'drawdown'
  balances: Record<ProductKey, number>
  total: number
  /** Own + state bonus invested this year (accumulation only), nominal */
  annualInvested?: number
  /** Expected gross salary this age, nominal (accumulation only) */
  salaryGrossMonthly?: number
  /** Gross drawn from each product this year (drawdown only), nominal. */
  draws?: Record<ProductKey, number>
}

export interface Summary {
  yearsToRetire: number
  yearsInRetirement: number
  totalContribMonthly: number
  stateContribCum: number
  portfolioNom: number
  monthlyGrossNom: number
  afterTaxNom: number
  stateNom: number
  totalMonthlyNom: number
  fvByProduct: Record<ProductKey, number>
  portfolioReal: number
  afterTaxReal: number
  stateReal: number
  totalMonthlyReal: number
  fvByProductReal: Record<ProductKey, number>
  /**
   * Lifetime gross withdrawals taken from each product across retirement,
   * nominal. Reflects the actual draining order under the active
   * `withdrawalStrategy` (so under `taxableFirst` / `taxEfficient` this is
   * typically NOT proportional to `fvByProduct`). Use this for "where does
   * my retirement cheque actually come from?" displays.
   */
  grossDrawsByProductNom: Record<ProductKey, number>
  /** Same lifetime gross withdrawals, deflated month-by-month to today's money. */
  grossDrawsByProductReal: Record<ProductKey, number>
  /** Cumulative fees paid across all products during accumulation, nominal. */
  lifetimeFeesNom: number
  /**
   * `lifetimeFeesNom` divided by the cumulative inflation factor at the *retirement*
   * date — i.e. expressed in retirement-day money, not a true PV of the per-year
   * payment stream. Fees paid early in accumulation are under-deflated by this
   * convention; treat as "retirement-date deflated total", not "today's money".
   */
  lifetimeFeesReal: number
  /** Cumulative withdrawal tax paid across retirement, nominal. */
  lifetimeWithdrawalTaxNom: number
  /**
   * `lifetimeWithdrawalTaxNom` divided by the cumulative inflation factor at the
   * *retirement* date. Same caveat as `lifetimeFeesReal`: taxes paid later in
   * retirement are under-deflated here; not a true PV of the payment stream.
   */
  lifetimeWithdrawalTaxReal: number
  /**
   * First age at which the portfolio is exhausted mid-retirement, or `null`
   * when the plan survives to `lifeExp`. Driven by the chosen withdrawal
   * strategy: tax-sequenced strategies can deplete earlier or later than a
   * pro-rata draw because the realised return-on-remaining-balances diverges
   * from the PMT-assumed balance-weighted retirement return.
   */
  depletionAge: number | null
  series: SeriesPoint[]
}

export interface PickedSummary {
  portfolio: number
  afterTax: number
  state: number
  total: number
  fvByProduct: Record<ProductKey, number>
  /** First age at which the portfolio is exhausted mid-retirement, or `null`. Real-mode-invariant. */
  depletionAge: number | null
  series: SeriesPoint[]
}
