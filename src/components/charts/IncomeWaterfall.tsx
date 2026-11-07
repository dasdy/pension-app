import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'

export const IncomeWaterfall = memo(function IncomeWaterfall({
  appState,
  summary,
}: {
  appState: AppState
  summary: Summary
}) {
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency
  const state = appState
  const real = state.realMode
  const gross = calc.plannedGrossDrawMonthly(state, summary)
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
    <figure>
      <div className="waterfall-rows" aria-hidden>
        {rows.map((r) => {
          const w = (Math.abs(r.value) / max) * 100
          const sign = r.subtract ? '−' : r.add ? '+' : ''
          return (
            <div key={r.label} className="waterfall-row">
              <div
                style={{
                  color: r.bold ? 'var(--ink)' : 'var(--ink-2)',
                  fontWeight: r.bold ? 600 : 400,
                }}
              >
                {r.label}
              </div>
              <div className="waterfall-bar-track">
                <div
                  className="waterfall-bar-fill"
                  style={{ width: `${w}%`, background: r.color, opacity: r.subtract ? 0.4 : 0.85 }}
                />
              </div>
              <div className="num" style={{ textAlign: 'right', fontWeight: r.bold ? 600 : 500 }}>
                {sign}
                {fmt.moneyShort(Math.abs(r.value), currency)}
              </div>
            </div>
          )
        })}
        {lifetimeFees > 0 && (
          <div
            style={{
              fontSize: 12,
              color: 'var(--ink-2)',
              marginTop: 12,
              display: 'flex',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              paddingTop: 8,
              borderTop: '1px dashed var(--rule)',
            }}
          >
            <span>{real ? t('charts:waterfall.feesReal') : t('charts:waterfall.feesNominal')}</span>
            <span className="num" style={{ fontWeight: 500 }}>
              −{fmt.moneyShort(lifetimeFees, currency)}
            </span>
          </div>
        )}
        <div
          style={{
            fontSize: 11,
            color: 'var(--muted)',
            marginTop: 12,
            fontStyle: 'italic',
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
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
})
