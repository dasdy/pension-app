import { getCountry } from '../countries'
import { drainFromGroups, withdrawalGroups } from '../drawdown'
import { cumulativeInflationFactor, projectionInflationRate } from '../inflation'
import { effectiveRetirementReturn, geometricReturnRate } from '../returns'
import type { ProductKey, Summary } from '../types'
import type { AppState } from '../types'
import {
  annualInvestedWithScale,
  contribScaleFactor,
  effectiveMonthly,
  productBonus,
  salaryNominalAtAge,
} from './contributions'
import { DrawLedger } from './ledgers'
import { plannedMonthlyRealForMode } from './withdrawal'

/** Raw output of one deterministic projection, consumed by `summary()`. */
export interface SimResult {
  series: Summary['series']
  stateContribCum: number
  lifetimeFeesNom: number
  effectiveWithdrawalNetRate: number | undefined
  plannedAnnualDrawFirstYear: number
  plannedMonthlyReal: number
  grossDrawsByProductNom: Record<ProductKey, number>
  grossDrawsByProductReal: Record<ProductKey, number>
  lifetimeWithdrawalTaxNom: number
  depletionAge: number | null
}

export function simulate(s: AppState): SimResult {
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
  // Drawdown bookkeeping: track gross draws per product (nominal + deflated) and
  // lifetime withdrawal tax, so summary() can compute the realised effective tax
  // rate and so the UI can surface a depletion age when the strategy runs the
  // portfolio dry. See `DrawLedger` for the flat vs bracket-aware tax paths.
  const ledger = new DrawLedger(country)
  let depletionAge: number | null = null
  let groups: ProductKey[][] = []
  let yearEndCumInfl = 1

  for (let y = 0; y <= yearsTotal; y++) {
    const age = s.currentAge + y
    const inAccum = age < s.retireAge
    const total = Object.values(balances).reduce((a, b) => a + b, 0)

    let annualInvested: number | undefined
    let salaryGrossMonthly: number | undefined
    if (inAccum) {
      annualInvested = annualInvestedWithScale(s, contribScaleFactor(s, y), y)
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
        const eff = effectiveMonthly(p, mScaled, s, y)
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
        stateContribCum += productBonus(p, s, y) * 12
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
        plannedMonthlyRealDraw = plannedMonthlyRealForMode(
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
          yearDraws[k] += taken
          ledger.recordDraw(s, k, taken, cumInflToMonth)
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
      // Year-end progressive tax on this year's combined taxDeferred draws.
      ledger.settleYear(yearEndCumInfl)
    }
  }
  const ledgerResult = ledger.finalize()
  return {
    series,
    stateContribCum,
    lifetimeFeesNom,
    effectiveWithdrawalNetRate: ledgerResult.effectiveWithdrawalNetRate,
    plannedAnnualDrawFirstYear: firstYearMonthlyNominalDraw * 12,
    plannedMonthlyReal: plannedMonthlyRealDraw,
    grossDrawsByProductNom: ledgerResult.grossDrawsByProductNom,
    grossDrawsByProductReal: ledgerResult.grossDrawsByProductReal,
    lifetimeWithdrawalTaxNom: ledgerResult.lifetimeWithdrawalTaxNom,
    depletionAge,
  }
}
