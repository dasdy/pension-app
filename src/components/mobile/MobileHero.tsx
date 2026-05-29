import type { CurrencyDef } from '../../lib/countries/types'
import type { PickedSummary } from '../../lib/types'
import { fmt } from '../../lib/format'

export function MobileHero({
  picked,
  currency,
  realMode,
}: {
  picked: PickedSummary
  currency: CurrencyDef
  realMode: boolean
}) {
  return (
    <section className="m-hero" aria-label="Projected retirement income">
      <div className="m-hero-label">Projected retirement income</div>
      <div className="m-hero-total">{fmt.money(picked.total, currency)}</div>
      <div className="m-hero-sub">
        per month ·{' '}
        {realMode ? `in today's ${currency.symbol}` : `future ${currency.symbol} at retirement`}
      </div>
      <div className="m-hero-chips">
        <div className="m-hero-chip">
          <div className="v">{fmt.moneyShort(picked.afterTax, currency)}</div>
          <div className="l">from investments</div>
        </div>
        <div className="m-hero-chip">
          <div className="v">{fmt.moneyShort(picked.state, currency)}</div>
          <div className="l">from state pension</div>
        </div>
        <div className="m-hero-chip">
          <div className="v">{fmt.moneyShort(picked.portfolio, currency)}</div>
          <div className="l">portfolio at retirement</div>
        </div>
      </div>
    </section>
  )
}
