import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const tax = real ? summary.lifetimeWithdrawalTaxReal : summary.lifetimeWithdrawalTaxNom
  const fees = real ? summary.lifetimeFeesReal : summary.lifetimeFeesNom
  const support = summary.stateContribCum

  const symbol = { symbol: currency.symbol }
  const tiles = [
    {
      id: 'tax',
      label: t('charts:lifetimeTotals.tax'),
      value: tax,
      sub: real
        ? t('charts:lifetimeTotals.taxSubReal')
        : t('charts:lifetimeTotals.taxSubNominal', symbol),
    },
    {
      id: 'fees',
      label: t('charts:lifetimeTotals.fees'),
      value: fees,
      sub: real
        ? t('charts:lifetimeTotals.feesSubReal')
        : t('charts:lifetimeTotals.feesSubNominal', symbol),
    },
    {
      id: 'support',
      label: t('charts:lifetimeTotals.support'),
      value: support,
      sub: t('charts:lifetimeTotals.supportSub'),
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
      {tiles.map((tile) => (
        <div key={tile.id}>
          <dt className="kpi-label">{tile.label}</dt>
          <dd className="kpi-value" style={{ margin: 0 }}>
            {fmt.moneyShort(tile.value, currency)}
          </dd>
          <dd className="kpi-sub" style={{ margin: 0 }}>
            {tile.sub}
          </dd>
        </div>
      ))}
    </dl>
  )
}
