import {
  defaultEmployerMatches,
  effectiveMonthlyInPot,
  externalBonusMonthly,
} from './contributionBenefits'
import { DEFAULT_COUNTRY_ID, getCountry } from './countries'
import { DEFAULT_INVESTMENT_RATE, roundMonthlyContrib } from './countries/_macro'
import type { CountryProfile, ProductDef, TaxCategory } from './countries/types'
import { drainFromGroups, withdrawalGroups } from './drawdown'
import { cumulativeInflationFactor, projectionInflationRate } from './inflation'
import { effectiveRetirementReturn, geometricReturnRate } from './returns'
import { bracketTax } from './tax'
import type { AppState, PickedSummary, ProductConfig, ProductKey, Summary } from './types'

export { withdrawalGroups } from './drawdown'

export function cloneAppState(state: AppState): AppState {
  return structuredClone(state)
}

/** Build the default `products` map from a country profile's `ProductDef[]`. */
function productsFromCountry(country: CountryProfile): Record<ProductKey, ProductConfig> {
  const out: Record<ProductKey, ProductConfig> = {}
  for (const p of country.products) {
    const fx = p.returnModel === 'fxBlended'
    out[p.key] = {
      monthly: p.defaultMonthly,
      initialBalance: 0,
      returnRate: p.defaultReturnRate,
      returnModel: p.returnModel ?? 'simple',
      assetReturn: p.defaultAssetReturn ?? p.defaultReturnRate,
      fxDriftLinked: fx,
      fxDrift: country.inflationAnnual,
      taxRate: p.defaultTaxRate,
      feesAnnual: p.defaultFees ?? 0,
      note: p.note,
    }
  }
  return out
}

function applyInvestmentRate(state: AppState, fractionOfNet: number): void {
  const country = getCountry(state.countryId)
  const net = country.netSalary(state.salary)
  const target = Math.max(0, net * fractionOfNet)
  const current = Object.values(state.products).reduce((a, p) => a + p.monthly, 0)
  if (current < 1) {
    for (const p of country.products) {
      state.products[p.key].monthly = roundMonthlyContrib(target * p.defaultAllocationShare)
    }
  } else {
    const scale = target / current
    for (const p of country.products) {
      const row = state.products[p.key]
      if (row) row.monthly = roundMonthlyContrib(row.monthly * scale)
    }
  }
}

export function defaultState(countryId: string = DEFAULT_COUNTRY_ID): AppState {
  const c = getCountry(countryId)
  const state: AppState = {
    countryId: c.id,
    currentAge: c.demographics.currentAge,
    retireAge: c.demographics.retireAge,
    lifeExp: c.demographics.lifeExpectancy,
    longevityMode: 'custom',
    salary: c.income.grossSalaryMonthly,
    salaryMode: 'monthly',
    necessaryExpenses: c.income.necessaryExpensesMonthly,
    inflation: c.inflationAnnual,
    retirementReturn: c.retirementReturnAnnual,
    realMode: true,
    statePension: c.income.statePensionMonthly,
    scaleContributionsWithInflation: true,
    scaleSalaryWithInflation: true,
    modelInflationVolatility: true,
    contractorMode: null,
    mcCrisis: { enabled: false, type: 'severe', age: 50 },
    tornadoMode: 'portfolio',
    fiTargetMode: 'lean',
    goalSeekTargetOverride: null,
    withdrawalStrategy: 'taxableFirst',
    withdrawalMode: 'amortized',
    withdrawalRate: 0.04,
    products: productsFromCountry(c),
    employerMatches: defaultEmployerMatches(c),
  }
  applyInvestmentRate(state, DEFAULT_INVESTMENT_RATE)
  return state
}

/** Year offset `y` from current age (same index as `simulate` loop). */
export function contribScaleFactor(state: AppState, yearOffset: number): number {
  if (!state.scaleContributionsWithInflation) return 1
  const country = getCountry(state.countryId)
  return cumulativeInflationFactor(state, country, yearOffset)
}

export function salaryNominalAtAge(state: AppState, age: number): number {
  const y = Math.max(0, age - state.currentAge)
  const country = getCountry(state.countryId)
  const f = state.scaleSalaryWithInflation ? cumulativeInflationFactor(state, country, y) : 1
  return state.salary * f
}

/**
 * State pension in today's purchasing power (real-mode convention).
 * Treated as CPI-indexed: constant in real terms, escalates in nominal projections.
 */
export function statePensionMonthlyReal(state: AppState): number {
  return state.statePension
}

/** State pension as a nominal monthly amount at the start of retirement. */
export function statePensionMonthlyNominalAtRetire(state: AppState, yearsToRetire: number): number {
  const country = getCountry(state.countryId)
  return state.statePension * cumulativeInflationFactor(state, country, yearsToRetire)
}

/**
 * Convert a planned real-constant gross monthly draw into the realised
 * after-tax monthly figure, weighted by where each Kč actually came from over
 * the retirement horizon.
 *
 * `grossDrawsRealByProduct` is the per-product lifetime gross drawn, in
 * today's money (i.e. nominal draws deflated to the start of retirement).
 * When no draws have been recorded (e.g. portfolio empty at retirement, or a
 * caller wiring up the helper before running `simulate`), we return the gross
 * draw unchanged rather than guessing a tax mix — the prior balance-weighted
 * fallback was removed when the per-product draw ledger landed in `simulate`.
 */
export function afterTaxMonthlyFromPlannedReal(
  state: AppState,
  plannedMonthlyRealGross: number,
  grossDrawsRealByProduct: Record<ProductKey, number>,
): number {
  const country = getCountry(state.countryId)
  let totalDraw = 0
  for (const k of Object.keys(grossDrawsRealByProduct)) totalDraw += grossDrawsRealByProduct[k]
  if (totalDraw <= 0) return plannedMonthlyRealGross
  let weightedNetRate = 0
  for (const p of country.products) {
    const row = state.products[p.key]
    const share = grossDrawsRealByProduct[p.key] / totalDraw
    weightedNetRate += share * (1 - row.taxRate)
  }
  return plannedMonthlyRealGross * weightedNetRate
}

export const calc = {
  /**
   * Net monthly pay from gross. When `state.contractorMode` is set and the
   * active country defines a matching IC sub-mode, the salary is treated as
   * monthly revenue and the IC formula is used; otherwise the country's
   * employee payroll function applies.
   */
  netSalary(state: AppState, gross: number): number {
    const country = getCountry(state.countryId)
    if (state.contractorMode && country.contractor) {
      const mode = country.contractor.modes.find((m) => m.key === state.contractorMode)
      if (mode) return mode.netSalary(gross)
    }
    return country.netSalary(gross)
  },

  totalMonthlyContrib(state: AppState): number {
    return Object.values(state.products).reduce((a, p) => a + p.monthly, 0)
  },

  setInvestmentRate(state: AppState, fractionOfNet: number): void {
    applyInvestmentRate(state, fractionOfNet)
  },

  /** Monthly bonus (state subsidy / employer match) for one product, excluding tax reinvest. */
  productBonus(productDef: ProductDef, state: AppState, yearOffset = 0): number {
    return externalBonusMonthly(state, productDef.key, yearOffset)
  },

  /** Total monthly inflow to the pot (own + subsidies + match + tax reinvest). */
  effectiveMonthly(
    productDef: ProductDef,
    monthly: number,
    state: AppState,
    yearOffset = 0,
  ): number {
    return effectiveMonthlyInPot(state, productDef.key, monthly, yearOffset)
  },

  /** Total own + state bonus invested in one full year at `yearOffset` from current age. */
  annualInvestedForYear(state: AppState, yearOffset: number): number {
    const f = contribScaleFactor(state, yearOffset)
    return this.annualInvestedWithScale(state, f, yearOffset)
  },

  /**
   * Same as `annualInvestedForYear` but the caller supplies the contribution
   * scaling factor directly — used by Monte Carlo to feed in a path-specific
   * cumulative inflation factor instead of the deterministic
   * `(1 + inflation)^yearOffset`. If `scaleContributionsWithInflation` is off,
   * the supplied factor is ignored (always 1).
   */
  annualInvestedWithScale(state: AppState, scale: number, yearOffset = 0): number {
    const f = state.scaleContributionsWithInflation ? scale : 1
    let t = 0
    for (const p of getCountry(state.countryId).products) {
      const mScaled = state.products[p.key].monthly * f
      t += this.effectiveMonthly(p, mScaled, state, yearOffset) * 12
    }
    return t
  },

  /**
   * Per-product version of `annualInvestedWithScale`. Returns the yearly
   * contribution (own + bonus) broken out by product key — sum across keys
   * equals `annualInvestedWithScale(state, scale)` exactly. Used by Monte
   * Carlo to evolve each product's balance with its own factor-driven return.
   */
  annualInvestedPerProductWithScale(
    state: AppState,
    scale: number,
    yearOffset = 0,
  ): Record<ProductKey, number> {
    const f = state.scaleContributionsWithInflation ? scale : 1
    const out: Record<ProductKey, number> = {}
    for (const p of getCountry(state.countryId).products) {
      const mScaled = state.products[p.key].monthly * f
      out[p.key] = this.effectiveMonthly(p, mScaled, state, yearOffset) * 12
    }
    return out
  },

  /**
   * Real-constant monthly draw (today's money) sustainable for `years` from
   * `portfolioNom`, given nominal return `r` and assumed inflation `i`.
   * Convert portfolio to real, solve PMT at the **effective monthly real rate**
   * `(1 + r/12)/(1 + i)^(1/12) − 1` — this matches the simulate-loop's monthly
   * compounding + monthly inflation escalation exactly, so the real balance
   * depletes at the end of the planning horizon. The returned value is the
   * planned real monthly spend in today's money; month-`m` nominal payment is
   * this value × `inflMultAtRetire` × `(1+i)^(m/12)`.
   */
  plannedMonthlyReal(
    portfolioNom: number,
    inflMultAtRetire: number,
    annualNominal: number,
    annualInflation: number,
    years: number,
  ): number {
    if (years <= 0) return 0
    const portfolioReal = portfolioNom / Math.max(1e-9, inflMultAtRetire)
    const rNomMonthly = annualNominal / 12
    const inflMonthly = Math.pow(1 + annualInflation, 1 / 12) - 1
    const rRealMonthly = (1 + rNomMonthly) / (1 + inflMonthly) - 1
    const n = Math.round(years * 12)
    if (Math.abs(rRealMonthly) < 1e-12) return portfolioReal / n
    return (portfolioReal * rRealMonthly) / (1 - Math.pow(1 + rRealMonthly, -n))
  },

  /**
   * Planned real-constant monthly draw (today's money) under the state's
   * `withdrawalMode`. Both engines size the draw exactly once at retirement
   * through this helper; everything downstream (real escalation, sequencing,
   * depletion tracking) is identical regardless of mode.
   * - `fixedRate`: `withdrawalRate × portfolioReal / 12` — the "4% rule". The
   *    return/inflation/years args are ignored (the rate is the policy).
   * - `amortized`: delegates to `plannedMonthlyReal` (PMT that depletes at lifeExp).
   */
  plannedMonthlyRealForMode(
    s: AppState,
    portfolioNom: number,
    inflMultAtRetire: number,
    annualNominal: number,
    annualInflation: number,
    years: number,
  ): number {
    if (s.withdrawalMode === 'fixedRate') {
      const portfolioReal = portfolioNom / Math.max(1e-9, inflMultAtRetire)
      return (s.withdrawalRate * portfolioReal) / 12
    }
    return this.plannedMonthlyReal(
      portfolioNom,
      inflMultAtRetire,
      annualNominal,
      annualInflation,
      years,
    )
  },

  simulate(s: AppState) {
    const country = getCountry(s.countryId)
    const yearsTotal = Math.max(1, s.lifeExp - s.currentAge)
    const yearsToRetire = Math.max(0, s.retireAge - s.currentAge)
    const series: Summary['series'] = []
    const balances: Record<ProductKey, number> = {}
    country.products.forEach((p) => (balances[p.key] = s.products[p.key]?.initialBalance ?? 0))
    let stateContribCum = 0
    let lifetimeFeesNom = 0
    let plannedMonthlyRealDraw = 0
    let firstYearMonthlyNominalDraw = 0
    let drawMonthIdx = 0
    let retirementRateMonthly = s.retirementReturn / 12
    const inflRate = projectionInflationRate(s, country)
    const monthlyInflStep = Math.pow(1 + inflRate, 1 / 12)
    let inflMultRetireAtRet = 1
    // Drawdown bookkeeping: track gross draws per product (nominal) and lifetime
    // tax paid, so summary() can compute the realised effective tax rate and so
    // the UI can surface a depletion age when the strategy runs the portfolio dry.
    const grossDrawsByProduct: Record<ProductKey, number> = {}
    country.products.forEach((p) => (grossDrawsByProduct[p.key] = 0))
    // Same draws deflated to today's money (start-of-projection). afterTaxReal weights each
    // product's tax by where lifetime spend really came from, so it must use real draws — a
    // nominal ledger over-weights products drained late in retirement (bigger inflated amounts).
    const grossDrawsByProductReal: Record<ProductKey, number> = {}
    country.products.forEach((p) => (grossDrawsByProductReal[p.key] = 0))
    let lifetimeWithdrawalTaxNom = 0
    let depletionAge: number | null = null
    let groups: ProductKey[][] = []
    // Bracket-aware withdrawal tax (B5). When the country defines a progressive
    // `retirementTaxBrackets` schedule, taxDeferred draws are taxed on the combined
    // *annual* draw at year-end (thresholds inflation-indexed) rather than the flat
    // per-product rate. taxable/taxFree products keep the flat per-month path. When
    // the schedule is absent every product uses the flat path — byte-identical to before.
    const brackets = country.retirementTaxBrackets
    const taxCatByKey: Record<ProductKey, TaxCategory> = {}
    country.products.forEach((p) => (taxCatByKey[p.key] = p.taxCategory))
    let annualTaxDeferredDrawNom = 0
    let annualTaxDeferredDrawReal = 0
    // Lifetime withdrawal tax deflated per-month (consistent with grossDrawsByProductReal),
    // used only on the bracket path to derive the realised effective net rate for afterTax income.
    let lifetimeWithdrawalTaxRealBracket = 0
    let yearEndCumInfl = 1

    for (let y = 0; y <= yearsTotal; y++) {
      const age = s.currentAge + y
      const inAccum = age < s.retireAge
      const total = Object.values(balances).reduce((a, b) => a + b, 0)

      let annualInvested: number | undefined
      let salaryGrossMonthly: number | undefined
      if (inAccum) {
        annualInvested = this.annualInvestedWithScale(s, contribScaleFactor(s, y), y)
        salaryGrossMonthly = salaryNominalAtAge(s, age)
      }

      series.push({
        year: y,
        age,
        phase: inAccum ? 'accumulation' : 'drawdown',
        balances: { ...balances },
        total,
        ...(annualInvested !== undefined ? { annualInvested } : {}),
        ...(salaryGrossMonthly !== undefined ? { salaryGrossMonthly } : {}),
      })

      if (inAccum) {
        const fContrib = contribScaleFactor(s, y)
        for (const p of country.products) {
          const row = s.products[p.key]
          const mScaled = row.monthly * fContrib
          const eff = this.effectiveMonthly(p, mScaled, s, y)
          // Geometric (μ − σ²/2): the realised compounded return of a process with
          // volatility σ undershoots its arithmetic mean. Using the arithmetic rate
          // here produced a deterministic line that sat well above the MC median over
          // long horizons (the headline KPI "over-promised"). σ comes from the same
          // factor mix MC uses, so deterministic now tracks MC median structurally.
          const rate = geometricReturnRate(row, p, s.inflation)
          const startBal = balances[p.key]
          balances[p.key] = startBal * (1 + rate) + eff * 12
          // Lifetime fees: charged against the year-average balance. Using start-of-year is
          // simpler and close enough for the headline number; contribution-side fees in the
          // year of deposit are negligible. Documented in Assumptions.
          lifetimeFeesNom += startBal * (row.feesAnnual ?? 0)
          stateContribCum += this.productBonus(p, s, y) * 12
        }
      } else {
        if (age === s.retireAge) {
          const portfolio = Object.values(balances).reduce((a, b) => a + b, 0)
          const yearsInRet = Math.max(1, s.lifeExp - s.retireAge)
          inflMultRetireAtRet = cumulativeInflationFactor(s, country, yearsToRetire)
          // Fee-adjusted retirement return: balance-weighted feesAnnual at retirement
          // subtracts from the user's `retirementReturn` scalar. Used for both PMT and
          // monthly compounding in the drawdown loop below.
          const rrAnnual = effectiveRetirementReturn(s, balances)
          retirementRateMonthly = rrAnnual / 12
          plannedMonthlyRealDraw = this.plannedMonthlyRealForMode(
            s,
            portfolio,
            inflMultRetireAtRet,
            rrAnnual,
            inflRate,
            yearsInRet,
          )
          firstYearMonthlyNominalDraw = plannedMonthlyRealDraw * inflMultRetireAtRet
          groups = withdrawalGroups(s)
        }
        // Real-constant policy: nominal draw escalates each month by (1+inflRate)^(1/12), so the
        // real value of every withdrawal stays exactly = plannedMonthlyRealDraw, which matches the
        // monthly-PMT depletion of the real balance at lifeExp. Every product grows at the same
        // frozen `retirementRateMonthly` here, so withdrawal sequencing (taxableFirst /
        // taxEfficient) only changes *which* product funds each draw — and therefore the lifetime
        // tax bill — not the total-balance trajectory: the pot still lands on lifeExp regardless of
        // strategy. (Per-product return divergence, where the surviving mix actually changes the
        // realised growth rate, is a Monte-Carlo-only effect — see monteCarlo.ts.) `depletionAge`
        // exists mainly for fixedRate mode, where the chosen % can exhaust the pot before lifeExp.
        const rm = retirementRateMonthly
        // Per-year gross draw per product (nominal), attached to this year's series row after the
        // monthly loop so the UI can chart which wrapper funds each year's spending (the sequencing
        // handoff). Sums to grossDrawsByProduct over all drawdown years.
        const yearDraws: Record<ProductKey, number> = {}
        country.products.forEach((p) => (yearDraws[p.key] = 0))
        for (let m = 0; m < 12; m++) {
          drawMonthIdx++
          // Apply monthly return to every product first.
          for (const p of country.products) balances[p.key] = balances[p.key] * (1 + rm)
          // Cumulative inflation from start-of-projection to this drawdown month. Dividing any
          // nominal amount drawn this month by it yields today's-money (real) value; since the
          // draw policy is real-constant, drawNomMonth / cumInflToMonth === plannedMonthlyRealDraw.
          const cumInflToMonth = inflMultRetireAtRet * Math.pow(monthlyInflStep, drawMonthIdx)
          yearEndCumInfl = cumInflToMonth
          const drawNomMonth = plannedMonthlyRealDraw * cumInflToMonth
          const shortfall = drainFromGroups(balances, groups, drawNomMonth, (k, taken) => {
            grossDrawsByProduct[k] += taken
            yearDraws[k] += taken
            const takenReal = taken / cumInflToMonth
            grossDrawsByProductReal[k] += takenReal
            if (brackets && taxCatByKey[k] === 'taxDeferred') {
              // Defer to the year-end progressive calc on the combined annual draw.
              annualTaxDeferredDrawNom += taken
              annualTaxDeferredDrawReal += takenReal
            } else {
              const tax = taken * s.products[k].taxRate
              lifetimeWithdrawalTaxNom += tax
              if (brackets) lifetimeWithdrawalTaxRealBracket += tax / cumInflToMonth
            }
          })
          // We couldn't fill the month. Only flag mid-retirement depletion — the PMT formula
          // is sized to consume the real balance exactly at `lifeExp`, so a last-year shortfall
          // is by design rather than a planning failure. The threshold is relative to the
          // monthly draw so it works at any currency scale (Kč vs UAH vs €).
          if (
            shortfall > Math.max(1e-6, drawNomMonth * 1e-6) &&
            depletionAge === null &&
            age < s.lifeExp
          ) {
            depletionAge = age
          }
        }
        // The current year's row was pushed at the top of the loop; record what each product funded.
        series[series.length - 1].draws = yearDraws
        // Year-end progressive tax on this year's combined taxDeferred draws. Bracket
        // thresholds (today's money) are scaled by cumulative inflation to this year so
        // a level real income doesn't get dragged into higher bands purely by inflation.
        if (brackets && annualTaxDeferredDrawNom > 0) {
          const scaled = brackets.map((b) => ({
            ceiling: b.ceiling === Infinity ? Infinity : b.ceiling * yearEndCumInfl,
            rate: b.rate,
          }))
          const annualTax = bracketTax(annualTaxDeferredDrawNom, scaled)
          lifetimeWithdrawalTaxNom += annualTax
          lifetimeWithdrawalTaxRealBracket +=
            (annualTax / annualTaxDeferredDrawNom) * annualTaxDeferredDrawReal
        }
        annualTaxDeferredDrawNom = 0
        annualTaxDeferredDrawReal = 0
      }
    }
    let totalGrossDrawsReal = 0
    for (const k of Object.keys(grossDrawsByProductReal))
      totalGrossDrawsReal += grossDrawsByProductReal[k]
    // Realised effective net-of-tax rate, defined only on the bracket path; lets summary()
    // keep afterTax income consistent with the bracket-aware lifetime tax (instead of the
    // flat share-weighted rate). Undefined ⇒ summary falls back to the flat computation.
    const effectiveWithdrawalNetRate =
      brackets && totalGrossDrawsReal > 0
        ? 1 - lifetimeWithdrawalTaxRealBracket / totalGrossDrawsReal
        : undefined
    return {
      series,
      stateContribCum,
      lifetimeFeesNom,
      effectiveWithdrawalNetRate,
      plannedAnnualDrawFirstYear: firstYearMonthlyNominalDraw * 12,
      plannedMonthlyReal: plannedMonthlyRealDraw,
      grossDrawsByProductNom: grossDrawsByProduct,
      grossDrawsByProductReal,
      lifetimeWithdrawalTaxNom,
      depletionAge,
    }
  },

  summary(s: AppState): Summary {
    const country = getCountry(s.countryId)
    const sim = this.simulate(s)
    const yearsToRetire = Math.max(0, s.retireAge - s.currentAge)
    const yearsInRetirement = Math.max(1, s.lifeExp - s.retireAge)

    const atRetire =
      sim.series.find((r) => r.age === s.retireAge) ?? sim.series[sim.series.length - 1]
    const portfolioNom = atRetire.total
    // Real-constant policy: headline "gross monthly" is the first-year nominal draw at retirement
    // (= planned real monthly × inflation factor to retirement). In subsequent years the nominal
    // payment grows with inflation so real spending stays constant — see calc.simulate.
    // Note: this is the value *at* the retirement boundary; the simulate loop escalates each draw
    // by (1+inflRate)^(1/12), so the first month actually paid is one inflation-step higher than
    // this headline. The gap is sub-one-month of inflation (cosmetic) and the boundary value is the
    // cleaner thing to display, so we intentionally don't shift it forward a month.
    const monthlyGrossNom = sim.plannedAnnualDrawFirstYear / 12
    const inflMult = cumulativeInflationFactor(s, country, yearsToRetire)

    // Real-mode income: today's purchasing power throughout retirement (real-constant draw policy).
    // Effective tax is weighted by where lifetime gross draws actually came from — so
    // sequencing strategies that drain heavily-taxed products first show a lower lifetime
    // tax than pro-rata, and vice versa.
    // Bracket-aware countries (B5): derive after-tax income from the realised effective
    // net rate so the income headline agrees with the progressive lifetime tax. Flat-rate
    // countries (effectiveWithdrawalNetRate undefined) keep the share-weighted computation.
    const afterTaxReal =
      sim.effectiveWithdrawalNetRate !== undefined
        ? sim.plannedMonthlyReal * sim.effectiveWithdrawalNetRate
        : afterTaxMonthlyFromPlannedReal(s, sim.plannedMonthlyReal, sim.grossDrawsByProductReal)
    const stateReal = statePensionMonthlyReal(s)
    const totalMonthlyReal = afterTaxReal + stateReal

    // Nominal-mode income: amounts at the start of retirement (first-year private draw + escalated state).
    const afterTaxNom = afterTaxReal * inflMult
    const stateNom = statePensionMonthlyNominalAtRetire(s, yearsToRetire)
    const totalMonthlyNom = afterTaxNom + stateNom

    let totalContribMonthly = 0
    const fvByProduct: Record<ProductKey, number> = {}
    for (const p of country.products) {
      const row = s.products[p.key]
      fvByProduct[p.key] = atRetire.balances[p.key]
      totalContribMonthly += row.monthly
    }

    const portfolioReal = portfolioNom / inflMult
    const fvByProductReal: Record<ProductKey, number> = {}
    for (const k of Object.keys(fvByProduct)) fvByProductReal[k] = fvByProduct[k] / inflMult

    return {
      yearsToRetire,
      yearsInRetirement,
      totalContribMonthly,
      stateContribCum: sim.stateContribCum,
      portfolioNom,
      monthlyGrossNom,
      afterTaxNom,
      stateNom,
      totalMonthlyNom,
      fvByProduct,
      portfolioReal,
      afterTaxReal,
      stateReal: s.statePension,
      totalMonthlyReal,
      fvByProductReal,
      grossDrawsByProductNom: sim.grossDrawsByProductNom,
      grossDrawsByProductReal: sim.grossDrawsByProductReal,
      lifetimeFeesNom: sim.lifetimeFeesNom,
      lifetimeFeesReal: sim.lifetimeFeesNom / inflMult,
      lifetimeWithdrawalTaxNom: sim.lifetimeWithdrawalTaxNom,
      lifetimeWithdrawalTaxReal: sim.lifetimeWithdrawalTaxNom / inflMult,
      depletionAge: sim.depletionAge,
      series: sim.series,
    }
  },

  retirementIncomeForRatio(state: AppState, summary: Summary): number {
    return state.realMode ? summary.totalMonthlyReal : summary.totalMonthlyNom
  },

  baselineNetForReplacement(state: AppState, summary: Summary): number {
    const netNow = this.netSalary(state, state.salary)
    if (state.realMode) return netNow
    if (state.scaleSalaryWithInflation) {
      const country = getCountry(state.countryId)
      const grossRet =
        state.salary * cumulativeInflationFactor(state, country, summary.yearsToRetire)
      return this.netSalary(state, grossRet)
    }
    return netNow
  },

  replacementRatio(state: AppState, summary: Summary): number {
    const ri = this.retirementIncomeForRatio(state, summary)
    const bn = this.baselineNetForReplacement(state, summary)
    return bn > 0 ? ri / bn : 0
  },

  /**
   * Today's-money monthly spend the user is targeting, per `fiTargetMode`:
   * lean ⇒ necessary expenses only; lifestyle ⇒ current take-home (net − contributions).
   * Drives both the FI target and the goal-seek default.
   */
  spendTargetMonthly(state: AppState): number {
    if (state.fiTargetMode === 'lean') return state.necessaryExpenses
    return Math.max(0, this.netSalary(state, state.salary) - this.totalMonthlyContrib(state))
  },

  yearsUntilFI(state: AppState, summary: Summary): { years: number | null; target: number } {
    const country = getCountry(state.countryId)
    const target = this.spendTargetMonthly(state) * 12 * 25
    if (target <= 0) return { years: null, target }

    const maxAge = state.retireAge
    for (const pt of summary.series) {
      if (pt.age > maxAge) break
      const yearOffset = pt.age - state.currentAge
      const deflator = cumulativeInflationFactor(state, country, yearOffset)
      const balanceReal = pt.total / deflator
      if (balanceReal >= target) return { years: yearOffset, target }
    }
    return { years: null, target }
  },

  /**
   * Coast-FIRE: have you already saved enough that, with **zero further
   * contributions**, your existing balances still coast to the FI target by
   * retirement? Re-runs the projection on a clone with every product's monthly
   * contribution set to 0 and employer matches disabled — so own deposits, state
   * bonuses, reinvested refunds, and matches all stop, leaving only growth on the
   * `initialBalance` already in each pot. The FI `target` is unchanged from
   * `yearsUntilFI`: it's derived from today's spending and doesn't depend on
   * whether you keep saving, so Coast-FIRE asks "is the same number already in
   * reach without me?". Returns the age the coasting balance first clears the
   * target (capped at `retireAge`), or `reached:false`/`age:null` when it never
   * does — meaning ongoing saving is still required.
   */
  coastFI(
    state: AppState,
    summary: Summary,
  ): { reached: boolean; age: number | null; target: number } {
    const { target } = this.yearsUntilFI(state, summary)
    if (target <= 0) return { reached: false, age: null, target }

    const country = getCountry(state.countryId)
    const coastState: AppState = {
      ...state,
      products: Object.fromEntries(
        Object.entries(state.products).map(([k, p]) => [k, { ...p, monthly: 0 }]),
      ),
      employerMatches: Object.fromEntries(
        Object.entries(state.employerMatches).map(([k, m]) => [k, { ...m, enabled: false }]),
      ),
    }

    const coastSummary = this.summary(coastState)
    for (const pt of coastSummary.series) {
      if (pt.age > state.retireAge) break
      const yearOffset = pt.age - state.currentAge
      const deflator = cumulativeInflationFactor(state, country, yearOffset)
      const balanceReal = pt.total / deflator
      if (balanceReal >= target) return { reached: true, age: pt.age, target }
    }
    return { reached: false, age: null, target }
  },

  /**
   * Gross monthly draw to *display* for the active mode. The drawdown policy is
   * real-constant, so the planned real draw is identical in every retirement year:
   * real mode therefore deflates the first-year nominal draw by the single
   * retirement-date inflation factor (a constant), NOT by each row's age — deflating
   * per age would wrongly show real spending shrinking over retirement. Nominal mode
   * returns the first-year figure, matching the headline KPI. Shared by DashboardView,
   * LifeRoadmap, and IncomeWaterfall so this convention can't drift between them.
   */
  plannedGrossDrawMonthly(s: AppState, summary: Summary): number {
    if (!s.realMode) return summary.monthlyGrossNom
    const country = getCountry(s.countryId)
    return summary.monthlyGrossNom / cumulativeInflationFactor(s, country, summary.yearsToRetire)
  },

  pick(s: AppState, summary: Summary): PickedSummary {
    if (s.realMode) {
      return {
        portfolio: summary.portfolioReal,
        afterTax: summary.afterTaxReal,
        state: summary.stateReal,
        total: summary.totalMonthlyReal,
        fvByProduct: summary.fvByProductReal,
        depletionAge: summary.depletionAge,
        series: summary.series.map((pt) => {
          const country = getCountry(s.countryId)
          const d = cumulativeInflationFactor(s, country, pt.age - s.currentAge)
          return {
            ...pt,
            total: pt.total / d,
            balances: Object.fromEntries(Object.entries(pt.balances).map(([k, v]) => [k, v / d])),
            ...(pt.annualInvested != null ? { annualInvested: pt.annualInvested / d } : {}),
            ...(pt.salaryGrossMonthly != null
              ? { salaryGrossMonthly: pt.salaryGrossMonthly / d }
              : {}),
            ...(pt.draws != null
              ? {
                  draws: Object.fromEntries(Object.entries(pt.draws).map(([k, v]) => [k, v / d])),
                }
              : {}),
          }
        }),
      }
    }
    return {
      portfolio: summary.portfolioNom,
      afterTax: summary.afterTaxNom,
      state: summary.stateNom,
      total: summary.totalMonthlyNom,
      fvByProduct: summary.fvByProduct,
      depletionAge: summary.depletionAge,
      series: summary.series,
    }
  },
}
