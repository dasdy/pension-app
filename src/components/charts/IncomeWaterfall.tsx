import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { waterfallModel, waterfallSign } from '../../lib/incomeWaterfall'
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
  const real = appState.realMode
  const { rows, lifetimeFees, stateShare } = waterfallModel(appState, summary)

  return (
    <figure>
      <div className="waterfall-rows" aria-hidden>
        {rows.map((r) => {
          return (
            <div key={r.id} className="waterfall-row">
              <div
                style={{
                  color: r.emphasis ? 'var(--ink)' : 'var(--ink-2)',
                  fontWeight: r.emphasis ? 600 : 400,
                }}
              >
                {tMsg(t, r.label)}
              </div>
              <div className="waterfall-bar-track">
                <div
                  className="waterfall-bar-fill"
                  style={{
                    width: `${r.barFraction * 100}%`,
                    background: r.color,
                    opacity: r.op === 'subtract' ? 0.4 : 0.85,
                  }}
                />
              </div>
              <div
                className="num"
                style={{ textAlign: 'right', fontWeight: r.emphasis ? 600 : 500 }}
              >
                {waterfallSign(r.op)}
                {fmt.moneyShort(r.value, currency)}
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
            fontSize: 12,
            color: 'var(--muted)',
            marginTop: 12,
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
              pct: fmt.decimal(stateShare * 100, 0, currency.locale),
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
              <tr key={r.id}>
                <th scope="row">{tMsg(t, r.label)}</th>
                <td>{fmt.money(r.value, currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  )
})
