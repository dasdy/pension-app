import { useTranslation } from 'react-i18next'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, PickedSummary, Summary } from '../../lib/types'

interface Props {
  appState: AppState
  summary: Summary
  picked: PickedSummary
}

export function MobileYearList({ appState, summary, picked }: Props) {
  const { t } = useTranslation(['common', 'dashboard'])
  const { retireAge, lifeExp, realMode } = appState
  const currency = getCountry(appState.countryId).currency
  const rows = picked.series.filter(
    (pt) => pt.age % 5 === 0 || pt.age === retireAge || pt.age === lifeExp,
  )
  const maxPort = Math.max(1, ...rows.map((r) => r.total))
  // `calc.plannedGrossDrawMonthly` already returns today's currency in real mode
  // (it deflates by the retirement-date inflation factor internally), so no further
  // per-row deflation is needed here.
  const annualGrossDraw = calc.plannedGrossDrawMonthly(appState, summary) * 12

  return (
    <div>
      <div
        style={{
          fontSize: 11.5,
          color: 'var(--muted)',
          marginBottom: 8,
          display: 'flex',
          justifyContent: 'space-between',
        }}
      >
        <span>{t('dashboard:mobile.years.barNote')}</span>
        <span>
          {realMode
            ? t('dashboard:mobile.years.basisReal', { symbol: currency.symbol })
            : t('dashboard:mobile.years.basisNominal', { symbol: currency.symbol })}
        </span>
      </div>
      {rows.map((pt) => {
        const isRet = pt.age >= retireAge
        const annualDraw = isRet ? annualGrossDraw : null
        const annualInvest = !isRet ? (pt.annualInvested ?? null) : null
        const pct = (pt.total / maxPort) * 100
        const subLabel = isRet
          ? annualDraw != null
            ? t('dashboard:mobile.years.draws', { amount: fmt.moneyShort(annualDraw, currency) })
            : ''
          : annualInvest != null
            ? t('dashboard:mobile.years.invests', {
                amount: fmt.moneyShort(annualInvest, currency),
              })
            : ''
        return (
          <div
            key={pt.age}
            className="m-year-row"
            data-age={pt.age}
            data-phase={isRet ? 'drawdown' : 'accumulating'}
          >
            <div className="m-year-age">
              <div className="num m-year-age-num">{pt.age}</div>
              <div className="m-year-age-label">{t('dashboard:mobile.years.age')}</div>
            </div>
            <div className="m-year-meat">
              <div className="m-year-top">
                <span className={`pill ${isRet ? 'pill-info' : 'pill-good'}`}>
                  {t(isRet ? 'phase.drawdown' : 'phase.accumulating')}
                </span>
                <span className="num m-year-port">{fmt.moneyShort(pt.total, currency)}</span>
              </div>
              <div className="m-year-bar">
                <div
                  className="m-year-bar-fill"
                  style={{
                    width: `${pct.toFixed(1)}%`,
                    background: isRet ? 'var(--terracotta)' : 'var(--sage)',
                  }}
                />
              </div>
              {subLabel ? <div className="m-year-sub">{subLabel}</div> : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}
