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
        <span>Bar = portfolio vs. its peak</span>
        <span>{realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`}</span>
      </div>
      {rows.map((pt) => {
        const isRet = pt.age >= retireAge
        const annualDraw = isRet ? annualGrossDraw : null
        const annualInvest = !isRet ? (pt.annualInvested ?? null) : null
        const pct = (pt.total / maxPort) * 100
        const subLabel = isRet
          ? annualDraw != null
            ? `draws ~${fmt.moneyShort(annualDraw, currency)}/yr`
            : ''
          : annualInvest != null
            ? `invests ~${fmt.moneyShort(annualInvest, currency)}/yr`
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
              <div className="m-year-age-label">age</div>
            </div>
            <div className="m-year-meat">
              <div className="m-year-top">
                <span className={`pill ${isRet ? 'pill-info' : 'pill-good'}`}>
                  {isRet ? 'drawdown' : 'accumulating'}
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
