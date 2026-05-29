import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'

interface Props {
  appState: AppState
  summary: Summary
}

export function MobileWaterfall({ appState, summary }: Props) {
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
    { label: 'Gross monthly draw', value: gross, color: 'var(--terracotta)' },
    { label: 'Income tax', value: tax, color: 'var(--warn)', subtract: true },
    { label: 'Net from portfolio', value: net, color: 'var(--terracotta)' },
    { label: 'State pension', value: statep, color: 'var(--blue)', add: true },
    { label: 'Total / month', value: total, color: 'var(--sage)', bold: true },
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
          <span>
            Lifetime fees paid (accumulation
            {real ? ', deflated to retirement-day money' : ''})
          </span>
          <span className="num" style={{ fontWeight: 500 }}>
            −{fmt.moneyShort(lifetimeFees, currency)}
          </span>
        </div>
      )}
      <div className="m-waterfall-foot-italic">
        <span>
          {real ? `in today's ${currency.symbol}` : `in future ${currency.symbol} at retirement`}
        </span>
        <span>{((statep / Math.max(total, 1)) * 100).toFixed(0)}% of income from the state</span>
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>Monthly retirement income waterfall</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Amount</th>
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
