import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { waterfallModel, waterfallSign } from '../../lib/incomeWaterfall'
import type { AppState, Summary } from '../../lib/types'

interface Props {
  appState: AppState
  summary: Summary
}

export function MobileWaterfall({ appState, summary }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency
  const real = appState.realMode
  const { rows, lifetimeFees, stateShare } = waterfallModel(appState, summary)

  return (
    <figure style={{ margin: 0 }}>
      {rows.map((r) => {
        return (
          <div key={r.id} className="m-waterfall-row">
            <div className="m-waterfall-head">
              <span
                className="m-waterfall-label"
                style={{
                  fontWeight: r.emphasis ? 600 : 500,
                  color: r.emphasis ? 'var(--ink)' : 'var(--ink-2)',
                }}
              >
                {tMsg(t, r.label)}
              </span>
              <span
                className="m-waterfall-amount num"
                style={{
                  fontWeight: r.emphasis ? 600 : 500,
                  color: r.emphasis ? 'var(--ink)' : 'var(--ink-2)',
                }}
              >
                {waterfallSign(r.op)}
                {fmt.moneyShort(r.value, currency)}
              </span>
            </div>
            <div className="m-waterfall-bar-track">
              <div
                className="m-waterfall-bar-fill"
                style={{
                  width: `${r.barFraction * 100}%`,
                  background: r.color,
                  opacity: r.op === 'subtract' ? 0.4 : 0.85,
                }}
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
            pct: fmt.decimal(stateShare * 100, 0, currency.locale),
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
}
