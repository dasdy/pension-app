import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'

/**
 * Surfaces three lifetime aggregates the engine already computes but the UI
 * never showed: withdrawal tax paid across retirement, fees paid during
 * accumulation, and the state + employer support captured along the way.
 *
 * Tax and fees follow the real/nominal toggle (they have deflated variants on
 * `Summary`). `stateContribCum` is a nominal cumulative sum with no real variant,
 * so it is shown nominal regardless of the toggle, with an explicit qualifier —
 * we deliberately do NOT fake-deflate it.
 */
export function LifetimeTotals({ appState, summary }: { appState: AppState; summary: Summary }) {
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const tax = real ? summary.lifetimeWithdrawalTaxReal : summary.lifetimeWithdrawalTaxNom
  const fees = real ? summary.lifetimeFeesReal : summary.lifetimeFeesNom
  const support = summary.stateContribCum

  const moneyNote = real ? "today's money" : `future ${currency.symbol}`

  const tiles = [
    {
      label: 'Lifetime withdrawal tax',
      value: tax,
      sub: `tax on every gross draw across retirement (${moneyNote})`,
    },
    {
      label: 'Lifetime fees paid',
      value: fees,
      sub: `product fees during accumulation (${moneyNote})`,
    },
    {
      label: 'State + employer support',
      value: support,
      sub: 'subsidies & matches added for free (nominal, summed over working life)',
    },
  ]

  return (
    <dl
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: 16,
        margin: 0,
      }}
    >
      {tiles.map((t) => (
        <div key={t.label}>
          <dt className="kpi-label">{t.label}</dt>
          <dd className="kpi-value" style={{ margin: 0 }}>
            {fmt.moneyShort(t.value, currency)}
          </dd>
          <dd className="kpi-sub" style={{ margin: 0 }}>
            {t.sub}
          </dd>
        </div>
      ))}
    </dl>
  )
}
