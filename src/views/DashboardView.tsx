import { useMemo } from 'react'
import { findBestProductKey } from '../components/charts/chartOptions'
import { ChartCard } from '../components/layout/ChartCard'
import { InputsPanel } from '../components/inputs/InputsPanel'
import { calc } from '../lib/calc'
import { getCountry } from '../lib/countries'
import { cumulativeInflationFactor } from '../lib/inflation'
import { fmt } from '../lib/format'
import { useAppStore } from '../store/useAppStore'

export function DashboardView() {
  const state = useAppStore()
  const summary = useMemo(() => calc.summary(state), [state])
  const picked = useMemo(() => calc.pick(state, summary), [state, summary])
  const country = getCountry(state.countryId)
  const currency = country.currency

  const ttl = state.realMode
    ? summary.afterTaxReal + summary.stateReal
    : summary.totalMonthlyNom
  const fromInv = state.realMode ? summary.afterTaxReal : summary.afterTaxNom
  const fromState = state.realMode ? summary.stateReal : summary.stateNom
  const portfolio = picked.portfolio
  const bestKey = findBestProductKey(state, summary)

  const tot = Object.values(picked.fvByProduct).reduce((a, b) => a + b, 0)

  return (
    <div className="view-wrap view-grid">
      <aside className="view-col-scroll">
        <div className="panel-title-wrap">
          <div className="panel-title">Your inputs</div>
          <div className="panel-sub">edit anything, everything updates</div>
        </div>
        <InputsPanel />
      </aside>

      <main className="view-col-scroll col gap-4">
        <section
          className="card card-pad-lg"
          style={{
            background: 'linear-gradient(180deg, var(--bg-2), var(--paper))',
            borderColor: 'var(--hair-2)',
          }}
          aria-label="Retirement income summary"
        >
          <div style={{ marginBottom: 16 }}>
            <div className="kpi-label">Your projected retirement income</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              {state.realMode ? `in today's ${currency.symbol}` : `at retirement, future ${currency.symbol}`}
            </div>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: 16,
            }}
          >
            <div>
              <div className="kpi-label">Total / month</div>
              <div className="kpi-value big">{fmt.money(ttl, currency)}</div>
              <div className="kpi-sub">after tax + state pension</div>
            </div>
            <div>
              <div className="kpi-label">From investments</div>
              <div className="kpi-value">{fmt.money(fromInv, currency)}</div>
              <div className="kpi-sub">{((fromInv / ttl) * 100 || 0).toFixed(0)}% of total</div>
            </div>
            <div>
              <div className="kpi-label">From state pension</div>
              <div className="kpi-value">{fmt.money(fromState, currency)}</div>
              <div className="kpi-sub">{((fromState / ttl) * 100 || 0).toFixed(0)}% of total</div>
            </div>
            <div>
              <div className="kpi-label">Portfolio at retirement</div>
              <div className="kpi-value">{fmt.moneyShort(portfolio, currency)}</div>
              <div className="kpi-sub">over {summary.yearsInRetirement} retirement years</div>
            </div>
          </div>
        </section>

        <ChartCard title="By product at retirement" subtitle="where your wealth comes from">
          {country.products.map((p) => {
            const v = picked.fvByProduct[p.key] ?? 0
            const pct = tot > 0 ? v / tot : 0
            return (
              <div key={p.key} className="breakdown-row">
                <div className="breakdown-row-head">
                  <span style={{ color: 'var(--ink-2)' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 9,
                        height: 9,
                        borderRadius: '50%',
                        background: p.accent,
                        marginRight: 6,
                        verticalAlign: 'middle',
                      }}
                    />
                    {p.shortName}
                  </span>
                  <span className="num">
                    {fmt.moneyShort(v, currency)} · {(pct * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="breakdown-bar">
                  <div
                    className="breakdown-bar-fill"
                    style={{ width: `${pct * 100}%`, background: p.accent }}
                  />
                </div>
              </div>
            )
          })}
        </ChartCard>

        <ChartCard title="Compare products" subtitle="edit monthly amounts — best efficiency highlighted">
          <div className="compare-grid">
            {country.products.map((p) => {
              const isBest = p.key === bestKey
              const fv = picked.fvByProduct[p.key] ?? 0
              const m = state.products[p.key]?.monthly ?? 0
              const share = portfolio > 0 ? (fv / portfolio) * 100 : 0
              return (
                <div key={p.key} className={`compare-card ${isBest ? 'best' : ''}`}>
                  <div className="compare-card-header" style={{ background: p.accent }}>
                    {p.shortName}
                  </div>
                  <div className="compare-card-body">
                    {isBest && <div className="compare-badge">best value</div>}
                    <label style={{ fontSize: 11, color: 'var(--muted)' }}>Monthly</label>
                    <div className="num-wrap" style={{ width: '100%', marginTop: 4, marginBottom: 8 }}>
                      <input
                        type="number"
                        value={m}
                        step={100}
                        min={0}
                        onChange={(e) =>
                          state.setProduct(p.key, 'monthly', parseFloat(e.target.value) || 0)
                        }
                        aria-label={`${p.shortName} monthly contribution`}
                      />
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: 11 }}>At retirement</div>
                    <div className="num" style={{ fontWeight: 600 }}>
                      {fmt.moneyShort(fv, currency)}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {share.toFixed(0)}% of portfolio
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </ChartCard>

        <ChartCard title="Year-by-year snapshot" subtitle="every 5 years">
          <table className="snapshot-table">
            <thead>
              <tr>
                <th>Age</th>
                <th>Phase</th>
                <th style={{ textAlign: 'right' }}>Annual invest.</th>
                <th style={{ textAlign: 'right' }}>Avg mo. invest</th>
                <th style={{ textAlign: 'right' }}>Gross salary</th>
                <th style={{ textAlign: 'right' }}>Portfolio</th>
                <th style={{ textAlign: 'right' }}>Annual draw</th>
              </tr>
            </thead>
            <tbody>
              {picked.series.map((pt) => {
                if (
                  pt.age % 5 !== 0 &&
                  pt.age !== state.retireAge &&
                  pt.age !== state.lifeExp
                )
                  return null
                const isRet = pt.age >= state.retireAge
                const draw =
                  isRet &&
                  fmt.moneyShort(
                    (summary.monthlyGrossNom * 12) /
                      (state.realMode
                        ? cumulativeInflationFactor(
                            state,
                            country,
                            pt.age - state.currentAge,
                          )
                        : 1),
                    currency,
                  )
                const investAnnual = pt.annualInvested
                const investAvgMo =
                  investAnnual != null ? investAnnual / 12 : undefined
                return (
                  <tr key={pt.age}>
                    <td className="num">{pt.age}</td>
                    <td>
                      <span className={`pill ${isRet ? 'pill-info' : 'pill-good'}`}>
                        {isRet ? 'drawdown' : 'accumulating'}
                      </span>
                    </td>
                    <td className="num num-col">
                      {!isRet && investAnnual != null ? fmt.moneyShort(investAnnual, currency) : '—'}
                    </td>
                    <td className="num num-col">
                      {!isRet && investAvgMo != null ? fmt.moneyShort(investAvgMo, currency) : '—'}
                    </td>
                    <td className="num num-col">
                      {!isRet && pt.salaryGrossMonthly != null ? fmt.moneyShort(pt.salaryGrossMonthly, currency) : '—'}
                    </td>
                    <td className="num num-col">{fmt.moneyShort(pt.total, currency)}</td>
                    <td className="num num-col">{draw || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ChartCard>

        <div className="note-callout">
          These are projections — markets vary year to year. Not financial advice.
        </div>
      </main>
    </div>
  )
}
