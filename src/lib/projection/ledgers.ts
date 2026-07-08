import type { CountryProfile, TaxCategory } from '../countries/types'
import { bracketTax } from '../tax'
import type { AppState, ProductKey } from '../types'

/** The withdrawal-tax / gross-draw ledger totals produced by a full drawdown. */
export interface LedgerResult {
  /** Lifetime gross drawn from each product across retirement, nominal. */
  grossDrawsByProductNom: Record<ProductKey, number>
  /** Same lifetime gross draws, deflated month-by-month to today's money. */
  grossDrawsByProductReal: Record<ProductKey, number>
  /** Cumulative withdrawal tax paid across retirement, nominal. */
  lifetimeWithdrawalTaxNom: number
  /**
   * Realised effective net-of-tax rate, defined only on the bracket path; lets
   * `summary()` keep after-tax income consistent with the bracket-aware lifetime
   * tax (instead of the flat share-weighted rate). Undefined ⇒ summary falls back
   * to the flat computation.
   */
  effectiveWithdrawalNetRate: number | undefined
}

/**
 * Accumulates per-product gross draws and lifetime withdrawal tax as the
 * drawdown loop drains the portfolio. Owns the two tax paths:
 *
 * - **Flat** (no `retirementTaxBrackets`, or a `taxable`/`taxFree` product):
 *   each draw is taxed per-month at the product's flat `taxRate`.
 * - **Bracket-aware** (B5): `taxDeferred` draws are deferred to a year-end
 *   progressive calc on the combined *annual* draw (thresholds inflation-indexed),
 *   rather than the flat per-product rate. When the schedule is absent every
 *   product uses the flat path — byte-identical to before.
 *
 * The real (today's money) ledgers deflate each draw month-by-month, so a level
 * real income isn't over-weighted by inflated amounts drawn late in retirement.
 */
export class DrawLedger {
  private readonly brackets: CountryProfile['retirementTaxBrackets']
  private readonly taxCatByKey: Record<ProductKey, TaxCategory> = {}
  private readonly grossDrawsByProduct: Record<ProductKey, number> = {}
  private readonly grossDrawsByProductReal: Record<ProductKey, number> = {}
  private lifetimeWithdrawalTaxNom = 0
  // Lifetime withdrawal tax deflated per-month (consistent with grossDrawsByProductReal),
  // used only on the bracket path to derive the realised effective net rate for afterTax income.
  private lifetimeWithdrawalTaxRealBracket = 0
  private annualTaxDeferredDrawNom = 0
  private annualTaxDeferredDrawReal = 0

  constructor(country: CountryProfile) {
    this.brackets = country.retirementTaxBrackets
    country.products.forEach((p) => {
      this.grossDrawsByProduct[p.key] = 0
      this.grossDrawsByProductReal[p.key] = 0
      this.taxCatByKey[p.key] = p.taxCategory
    })
  }

  /** Record a single product's draw for one month, `cumInflToMonth` deflating it to real. */
  recordDraw(state: AppState, key: ProductKey, taken: number, cumInflToMonth: number): void {
    this.grossDrawsByProduct[key] += taken
    const takenReal = taken / cumInflToMonth
    this.grossDrawsByProductReal[key] += takenReal
    if (this.brackets && this.taxCatByKey[key] === 'taxDeferred') {
      // Defer to the year-end progressive calc on the combined annual draw.
      this.annualTaxDeferredDrawNom += taken
      this.annualTaxDeferredDrawReal += takenReal
    } else {
      const tax = taken * state.products[key].taxRate
      this.lifetimeWithdrawalTaxNom += tax
      if (this.brackets) this.lifetimeWithdrawalTaxRealBracket += tax / cumInflToMonth
    }
  }

  /**
   * Year-end progressive tax on this year's combined taxDeferred draws. Bracket
   * thresholds (today's money) are scaled by cumulative inflation to this year
   * (`yearEndCumInfl`) so a level real income doesn't get dragged into higher
   * bands purely by inflation. Resets the per-year taxDeferred accumulators.
   */
  settleYear(yearEndCumInfl: number): void {
    if (this.brackets && this.annualTaxDeferredDrawNom > 0) {
      const scaled = this.brackets.map((b) => ({
        ceiling: b.ceiling === Infinity ? Infinity : b.ceiling * yearEndCumInfl,
        rate: b.rate,
      }))
      const annualTax = bracketTax(this.annualTaxDeferredDrawNom, scaled)
      this.lifetimeWithdrawalTaxNom += annualTax
      this.lifetimeWithdrawalTaxRealBracket +=
        (annualTax / this.annualTaxDeferredDrawNom) * this.annualTaxDeferredDrawReal
    }
    this.annualTaxDeferredDrawNom = 0
    this.annualTaxDeferredDrawReal = 0
  }

  finalize(): LedgerResult {
    let totalGrossDrawsReal = 0
    for (const k of Object.keys(this.grossDrawsByProductReal))
      totalGrossDrawsReal += this.grossDrawsByProductReal[k]
    const effectiveWithdrawalNetRate =
      this.brackets && totalGrossDrawsReal > 0
        ? 1 - this.lifetimeWithdrawalTaxRealBracket / totalGrossDrawsReal
        : undefined
    return {
      grossDrawsByProductNom: this.grossDrawsByProduct,
      grossDrawsByProductReal: this.grossDrawsByProductReal,
      lifetimeWithdrawalTaxNom: this.lifetimeWithdrawalTaxNom,
      effectiveWithdrawalNetRate,
    }
  }
}
