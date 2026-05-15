import { ASSUMPTION_DEFAULTS, DEFAULT_PRODUCTS } from './assumptionDefaults'
import { DEFAULT_MIX, PRODUCTS } from './products'
import type { AppState, PickedSummary, ProductKey, Summary } from './types'

export function cloneAppState(state: AppState): AppState {
  return structuredClone(state)
}

export function defaultState(): AppState {
  const a = ASSUMPTION_DEFAULTS
  return {
    currentAge: a.demographics.currentAge,
    retireAge: a.demographics.retireAge,
    lifeExp: a.demographics.lifeExpectancy,
    salary: a.incomeKc.grossSalaryMonthly,
    necessaryExpenses: a.incomeKc.necessaryExpensesMonthly,
    inflation: a.inflationAnnual,
    retirementReturn: a.retirementReturnAnnual,
    realMode: true,
    statePension: a.incomeKc.statePensionMonthly,
    scaleContributionsWithInflation: true,
    scaleSalaryWithInflation: true,
    mcCrisis: { enabled: false, type: 'severe', age: 50 },
    tornadoMode: 'portfolio',
    products: structuredClone(DEFAULT_PRODUCTS),
  }
}

/** Year offset `y` from current age (same index as `simulate` loop). */
export function contribScaleFactor(state: AppState, yearOffset: number): number {
  if (!state.scaleContributionsWithInflation) return 1
  return Math.pow(1 + state.inflation, yearOffset)
}

export function salaryNominalAtAge(state: AppState, age: number): number {
  const y = Math.max(0, age - state.currentAge)
  const f = state.scaleSalaryWithInflation ? Math.pow(1 + state.inflation, y) : 1
  return state.salary * f
}

export const calc = {
  netSalary(gross: number): number {
    if (gross <= 0) return 0
    const p = ASSUMPTION_DEFAULTS.payroll
    const si = gross * p.socialInsuranceRate
    const hi = gross * p.healthInsuranceRate
    const threshold = p.incomeTaxThresholdMonthlyKc
    let tax: number
    if (gross <= threshold) tax = gross * p.incomeTaxRateLow
    else tax = threshold * p.incomeTaxRateLow + (gross - threshold) * p.incomeTaxRateHigh
    tax = Math.max(0, tax - p.monthlyTaxCreditKc)
    return Math.max(0, gross - si - hi - tax)
  },

  totalMonthlyContrib(state: AppState): number {
    return Object.values(state.products).reduce((a, p) => a + p.monthly, 0)
  },

  setInvestmentRate(state: AppState, fractionOfNet: number): void {
    const net = this.netSalary(state.salary)
    const target = Math.max(0, net * fractionOfNet)
    const current = this.totalMonthlyContrib(state)
    if (current < 1) {
      for (const k of Object.keys(state.products) as ProductKey[]) {
        const share = DEFAULT_MIX[k] || 0
        state.products[k].monthly = Math.round((target * share) / 100) * 100
      }
    } else {
      const scale = target / current
      for (const k of Object.keys(state.products) as ProductKey[]) {
        state.products[k].monthly = Math.round((state.products[k].monthly * scale) / 100) * 100
      }
    }
  },

  dpsStateBonus(monthly: number): number {
    if (monthly < 500) return 0
    if (monthly < 1700) return 0
    return Math.min(340, 0.2 * Math.min(1700, monthly - 1700) + 0)
  },

  savingsStateBonus(monthly: number): number {
    return Math.min(167, monthly * 0.1)
  },

  effectiveMonthly(key: ProductKey, monthly: number): number {
    if (key === 'dps') return monthly + this.dpsStateBonus(monthly)
    if (key === 'savings') return monthly + this.savingsStateBonus(monthly)
    return monthly
  },

  /** Total own + state bonus invested in one full year at `yearOffset` from current age. */
  annualInvestedForYear(state: AppState, yearOffset: number): number {
    const f = contribScaleFactor(state, yearOffset)
    let t = 0
    for (const p of PRODUCTS) {
      const mScaled = state.products[p.key].monthly * f
      t += this.effectiveMonthly(p.key, mScaled) * 12
    }
    return t
  },

  fvAnnuity(monthly: number, annualRate: number, years: number): number {
    if (years <= 0) return 0
    const r = annualRate / 12
    const n = Math.round(years * 12)
    if (Math.abs(r) < 1e-9) return monthly * n
    return monthly * ((Math.pow(1 + r, n) - 1) / r)
  },

  monthlyDraw(portfolio: number, annualRate: number, years: number): number {
    if (years <= 0) return 0
    const r = annualRate / 12
    const n = Math.round(years * 12)
    if (Math.abs(r) < 1e-9) return portfolio / n
    return (portfolio * r) / (1 - Math.pow(1 + r, -n))
  },

  simulate(s: AppState) {
    const yearsTotal = Math.max(1, s.lifeExp - s.currentAge)
    const series: Summary['series'] = []
    const balances = {} as Record<ProductKey, number>
    PRODUCTS.forEach((p) => (balances[p.key] = 0))
    let stateContribCum = 0
    let plannedMonthlyDraw = 0

    for (let y = 0; y <= yearsTotal; y++) {
      const age = s.currentAge + y
      const inAccum = age < s.retireAge
      const total = Object.values(balances).reduce((a, b) => a + b, 0)

      let annualInvested: number | undefined
      let salaryGrossMonthly: number | undefined
      if (inAccum) {
        annualInvested = this.annualInvestedForYear(s, y)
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
        for (const p of PRODUCTS) {
          const mScaled = s.products[p.key].monthly * fContrib
          const eff = this.effectiveMonthly(p.key, mScaled)
          balances[p.key] =
            balances[p.key] * (1 + s.products[p.key].returnRate) + eff * 12
          if (p.key === 'dps')
            stateContribCum += this.dpsStateBonus(mScaled) * 12
          if (p.key === 'savings')
            stateContribCum += this.savingsStateBonus(mScaled) * 12
        }
      } else {
        if (age === s.retireAge) {
          const portfolio = Object.values(balances).reduce((a, b) => a + b, 0)
          const yearsInRet = Math.max(1, s.lifeExp - s.retireAge)
          plannedMonthlyDraw = this.monthlyDraw(portfolio, s.retirementReturn, yearsInRet)
        }
        // `monthlyDraw` is a *monthly* annuity; we compound and withdraw monthly so
        // yearly snapshots match that model (annual one-step + annual withdrawal undervalues draws).
        const rm = s.retirementReturn / 12
        for (let m = 0; m < 12; m++) {
          const tot = Object.values(balances).reduce((a, b) => a + b, 0)
          for (const p of PRODUCTS) {
            const share = tot > 0 ? balances[p.key] / tot : 0
            balances[p.key] = balances[p.key] * (1 + rm) - plannedMonthlyDraw * share
            if (balances[p.key] < 0) balances[p.key] = 0
          }
        }
      }
    }
    return { series, stateContribCum, plannedAnnualDraw: plannedMonthlyDraw * 12 }
  },

  summary(s: AppState): Summary {
    const sim = this.simulate(s)
    const yearsToRetire = Math.max(0, s.retireAge - s.currentAge)
    const yearsInRetirement = Math.max(1, s.lifeExp - s.retireAge)

    const atRetire =
      sim.series.find((r) => r.age === s.retireAge) || sim.series[sim.series.length - 1]
    const portfolioNom = atRetire.total
    const monthlyGrossNom = this.monthlyDraw(portfolioNom, s.retirementReturn, yearsInRetirement)

    let afterTaxNom = 0
    let totalContribMonthly = 0
    const fvByProduct = {} as Record<ProductKey, number>
    for (const p of PRODUCTS) {
      const share = portfolioNom > 0 ? atRetire.balances[p.key] / portfolioNom : 0
      afterTaxNom += share * monthlyGrossNom * (1 - s.products[p.key].taxRate)
      fvByProduct[p.key] = atRetire.balances[p.key]
      totalContribMonthly += s.products[p.key].monthly
    }

    const inflMult = Math.pow(1 + s.inflation, yearsToRetire)
    const stateNom = s.statePension * inflMult
    const totalMonthlyNom = afterTaxNom + stateNom

    const defl = inflMult
    const portfolioReal = portfolioNom / defl
    const afterTaxReal = afterTaxNom / defl
    const totalMonthlyReal = afterTaxReal + s.statePension
    const fvByProductReal = {} as Record<ProductKey, number>
    for (const k of Object.keys(fvByProduct) as ProductKey[])
      fvByProductReal[k] = fvByProduct[k] / defl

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
      series: sim.series,
    }
  },

  retirementIncomeForRatio(state: AppState, summary: Summary): number {
    return state.realMode ? summary.afterTaxReal + summary.stateReal : summary.totalMonthlyNom
  },

  baselineNetForReplacement(state: AppState, summary: Summary): number {
    const netNow = this.netSalary(state.salary)
    if (state.realMode) return netNow
    if (state.scaleSalaryWithInflation) {
      const grossRet = state.salary * Math.pow(1 + state.inflation, summary.yearsToRetire)
      return this.netSalary(grossRet)
    }
    return netNow
  },

  replacementRatio(state: AppState, summary: Summary): number {
    const ri = this.retirementIncomeForRatio(state, summary)
    const bn = this.baselineNetForReplacement(state, summary)
    return bn > 0 ? ri / bn : 0
  },

  pick(s: AppState, summary: Summary): PickedSummary {
    if (s.realMode) {
      return {
        portfolio: summary.portfolioReal,
        afterTax: summary.afterTaxReal,
        state: summary.stateReal,
        total: summary.afterTaxReal + summary.stateReal,
        fvByProduct: summary.fvByProductReal,
        series: summary.series.map((pt) => {
          const d = Math.pow(1 + s.inflation, pt.age - s.currentAge)
          return {
            ...pt,
            total: pt.total / d,
            balances: Object.fromEntries(
              Object.entries(pt.balances).map(([k, v]) => [
                k,
                (v as number) / d,
              ]),
            ) as Record<ProductKey, number>,
            ...(pt.annualInvested != null ? { annualInvested: pt.annualInvested / d } : {}),
            ...(pt.salaryGrossMonthly != null ? { salaryGrossMonthly: pt.salaryGrossMonthly / d } : {}),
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
      series: summary.series,
    }
  },
}
