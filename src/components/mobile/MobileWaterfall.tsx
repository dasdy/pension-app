import { useTranslation } from 'react-i18next'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'

interface Props {
  appState: AppState
  summary: Summary
}

export function MobileWaterfall({ appState, summary }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const gross = calc.plannedGrossDrawMonthly(appState, summary)
  const net = real ? summary.afterTaxReal : summary.afterTaxNom
  const tax = Math.max(0, gross - net)
  const statep = real ? summary.stateReal : summary.stateNom
  const total = net + statep
  const max = Math.max(gross, total, 1)
  const lifetimeFees = real ? summary.lifetimeFeesReal : summary.lifetimeFeesNom

  const rows = [
    { label: t('charts:waterfall.gross'), value: gross, color: 'var(--terracotta)' },
    { label: t('charts:waterfall.tax'), value: tax, color: 'var(--warn)', subtract: true },
    { label: t('charts:waterfall.net'), value: net, color: 'var(--terracotta)' },
    { label: t('charts:waterfall.statePension'), value: statep, color: 'var(--blue)', add: true },
    { label: t('charts:waterfall.total'), value: total, color: 'var(--sage)', bold: true },
  ]

  return (
    <figure style={{ margin: 0 }}>
      {rows.map((r) => {
        const w = (Math.abs(r.value) / max) * 100
        const sign = r.subtract ? '−' : r.add ? '+' : ''
        return (
          <div key={r.label} className="m-waterfall-row">
            <div className="m-waterfall-head">
              <span
                className="m-waterfall-label"
                style={{
                  fontWeight: r.bold ? 600 : 500,
                  color: r.bold ? 'var(--ink)' : 'var(--ink-2)',
                }}
              >
                {r.label}
              </span>
              <span
                className="m-waterfall-amount num"
                style={{
                  fontWeight: r.bold ? 600 : 500,
                  color: r.bold ? 'var(--ink)' : 'var(--ink-2)',
                }}
              >
                {sign}
                {fmt.moneyShort(Math.abs(r.value), currency)}
              </span>
            </div>
            <div className="m-waterfall-bar-track">
              <div
                className="m-waterfall-bar-fill"
                style={{ width: `${w}%`, background: r.color, opacity: r.subtract ? 0.4 : 0.85 }}
              />
            </div>
          </div>
        )
      })}
      {lifetimeFees > 0 && (
        <div className="m-waterfall-foot">
          <span>{real ? t('charts:waterfall.feesReal') : t('charts:waterfall.feesNominal')}</span>
          <span className="num" style={{ fontWeight: 500 }}>
            −{fmt.moneyShort(lifetimeFees, currency)}
          </span>
        </div>
      )}
      <div className="m-waterfall-foot-italic">
        <span>
          {real
            ? t('charts:waterfall.basisReal', { symbol: currency.symbol })
            : t('charts:waterfall.basisNominal', { symbol: currency.symbol })}
        </span>
        <span>
          {t('charts:waterfall.fromState', {
            pct: ((statep / Math.max(total, 1)) * 100).toFixed(0),
          })}
        </span>
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>{t('charts:waterfall.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('charts:waterfall.step')}</th>
              <th scope="col">{t('charts:waterfall.amount')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td>{fmt.money(Math.abs(r.value), currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
}
