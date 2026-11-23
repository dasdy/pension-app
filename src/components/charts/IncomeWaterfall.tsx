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
            <div key={r.id} className="waterfall-row" data-emphasis={r.emphasis || undefined}>
              <div className="waterfall-label">{tMsg(t, r.label)}</div>
              <div className="waterfall-bar-track">
                <div
                  className="waterfall-bar-fill"
                  data-op={r.op}
                  style={{ width: `${r.barFraction * 100}%`, background: r.color }}
                />
              </div>
              <div className="num waterfall-value">
                {waterfallSign(r.op)}
                {fmt.moneyShort(r.value, currency)}
              </div>
            </div>
          )
        })}
        {lifetimeFees > 0 && (
          <div className="waterfall-foot">
            <span>{real ? t('charts:waterfall.feesReal') : t('charts:waterfall.feesNominal')}</span>
            <span className="num waterfall-fee">−{fmt.moneyShort(lifetimeFees, currency)}</span>
          </div>
        )}
        <div className="waterfall-basis">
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
