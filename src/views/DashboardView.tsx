import { useMemo } from 'react'
import { findBestProductKey } from '../lib/findBestProduct'
import { InfoBtn } from '../components/inputs/InfoBtn'
import { ChartCard } from '../components/layout/ChartCard'
import { LifetimeTotals } from '../components/charts/LifetimeTotals'
import { StrategyComparison } from '../components/charts/StrategyComparison'
import { WithdrawalModeComparison } from '../components/charts/WithdrawalModeComparison'
import { ModeDeltaReadout } from '../components/charts/ModeDeltaReadout'
import { BenefitCapGauges } from '../components/charts/BenefitCapGauges'
import { GoalSeekCard } from '../components/dashboard/GoalSeekCard'
import { InputsPanel } from '../components/inputs/InputsPanel'
import { calc } from '../lib/calc'
import { benefitGauges } from '../lib/benefitGauges'
import { modeDelta } from '../lib/modeDelta'
import { getCountry } from '../lib/countries'
import { fmt } from '../lib/format'
import { INFO } from '../lib/info'
import { useAppStore } from '../store/useAppStore'

export function DashboardView() {
  const state = useAppStore()
  const summary = useMemo(() => calc.summary(state), [state])
  const picked = useMemo(() => calc.pick(state, summary), [state, summary])
  const country = getCountry(state.countryId)
  const currency = country.currency

  const ttl = picked.total
  const fromInv = picked.afterTax
  const fromState = picked.state
  const portfolio = picked.portfolio
  // The headline draw is the first-/every-surviving-year figure. If the chosen draw runs the
  // pot dry before lifeExp, this level does NOT hold "across retirement": income collapses to
  // the state pension alone from `depletesAt`. Surface that next to the number so the headline
  // can't read as a guaranteed-for-life annuity.
  const depletesAt = picked.depletionAge
  const bestKey = findBestProductKey(state, summary)
  const fi = useMemo(() => calc.yearsUntilFI(state, summary), [state, summary])
  const coast = useMemo(() => calc.coastFI(state, summary), [state, summary])
  const capGauges = useMemo(() => benefitGauges(state), [state])

  const tot = Object.values(picked.fvByProduct).reduce((a, b) => a + b, 0)

  return (
    <div className="view-wrap view-grid">
      <aside className="view-col-scroll" aria-label="Calculator inputs">
        <div className="panel-title-wrap">
          <h2 className="panel-title">Your inputs</h2>
          <p className="panel-sub">edit anything, everything updates</p>
        </div>
        <InputsPanel />
      </aside>

      <main id="main-content" className="view-col-scroll col gap-4">
        <section
          className="card card-pad-lg"
          style={{
            background: 'linear-gradient(180deg, var(--bg-2), var(--paper))',
            borderColor: 'var(--hair-2)',
          }}
        >
          <header style={{ marginBottom: 16 }}>
            <h1
              className="kpi-label"
              style={{ fontSize: 'inherit', fontWeight: 'inherit', margin: 0 }}
            >
              Your projected retirement income
            </h1>
            <p style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 0' }}>
              {depletesAt !== null
                ? state.realMode
                  ? `in today's ${currency.symbol} — holds only until age ${depletesAt}, then the state pension alone`
                  : `first retirement year, future ${currency.symbol} — holds until age ${depletesAt}, then the state pension alone`
                : state.realMode
                  ? `in today's ${currency.symbol} — real-constant across retirement`
                  : `first retirement year, future ${currency.symbol} — nominal payments rise with inflation thereafter`}
            </p>
          </header>
          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: 16,
              margin: 0,
            }}
          >
            <div>
              <dt className="kpi-label">Total / month</dt>
              <dd className="kpi-value big" style={{ margin: 0 }}>
                {fmt.money(ttl, currency)}
              </dd>
              <dd className="kpi-sub" style={{ margin: 0 }}>
                {depletesAt !== null
                  ? `after tax + state pension · until age ${depletesAt}`
                  : state.realMode
                    ? 'after tax + state pension'
                    : 'after tax + state pension · year 1'}
              </dd>
            </div>
            <div>
              <dt className="kpi-label">From investments</dt>
              <dd className="kpi-value" style={{ margin: 0 }}>
                {fmt.money(fromInv, currency)}
              </dd>
              <dd className="kpi-sub" style={{ margin: 0 }}>
                {((fromInv / ttl) * 100 || 0).toFixed(0)}% of total
              </dd>
            </div>
            <div>
              <dt className="kpi-label">From state pension</dt>
              <dd className="kpi-value" style={{ margin: 0 }}>
                {fmt.money(fromState, currency)}
              </dd>
              <dd className="kpi-sub" style={{ margin: 0 }}>
                {((fromState / ttl) * 100 || 0).toFixed(0)}% of total
              </dd>
            </div>
            <div>
              <dt className="kpi-label">Portfolio at retirement</dt>
              <dd className="kpi-value" style={{ margin: 0 }}>
                {fmt.moneyShort(portfolio, currency)}
              </dd>
              <dd className="kpi-sub" style={{ margin: 0 }}>
                over {summary.yearsInRetirement} retirement years
              </dd>
            </div>
            <div>
              <dt className="kpi-label">
                Years until FI
                <InfoBtn info={INFO.fi} />
              </dt>
              <dd className="kpi-value" style={{ margin: 0 }}>
                {fi.years === null ? '—' : `${fi.years} years`}
              </dd>
              <dd className="kpi-sub" style={{ margin: 0 }}>
                {fi.target <= 0
                  ? state.fiTargetMode === 'lean'
                    ? 'set necessary expenses first'
                    : 'set spending first'
                  : `${fmt.moneyShort(fi.target, currency)} target · ${
                      fi.years === null
                        ? 'not at this rate'
                        : state.fiTargetMode === 'lean'
                          ? 'necessities only'
                          : "today's spending"
                    }`}
              </dd>
              {fi.target > 0 && (
                <dd className="kpi-sub" style={{ margin: '2px 0 0' }}>
                  <span style={{ fontWeight: 600 }}>Coast-FIRE:</span>{' '}
                  {coast.reached
                    ? `reached — savings coast to target by ${coast.age}`
                    : 'not yet — needs ongoing saving'}
                  <InfoBtn info={INFO.coastFi} />
                </dd>
              )}
            </div>
          </dl>
        </section>

        <GoalSeekCard />

        <ChartCard
          title="Today's money or future money?"
          subtitle={`What the ${currency.symbol} toggle above changes — the same plan in both bases, side by side.`}
        >
          <ModeDeltaReadout {...modeDelta(summary)} realMode={state.realMode} currency={currency} />
        </ChartCard>

        {capGauges.length > 0 && (
          <ChartCard
            title="Are you capturing your country benefits?"
            subtitle={`How full your ${country.name} deduction and state-bonus caps are at this year's contributions.`}
          >
            <BenefitCapGauges rows={capGauges} countryName={country.name} currency={currency} />
          </ChartCard>
        )}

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

        <ChartCard
          title="Compare products"
          subtitle="edit monthly amounts — highest projected value per contribution highlighted"
        >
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
                    {isBest && (
                      <div
                        className="compare-badge"
                        title="Highest projected value at retirement per unit you contribute out of pocket. A rough efficiency metric only — it ignores risk, liquidity, lock-ups, contribution caps, and any starting balance."
                      >
                        best value per contribution
                      </div>
                    )}
                    <label style={{ fontSize: 11, color: 'var(--muted)' }}>Monthly</label>
                    <div
                      className="num-wrap"
                      style={{ width: '100%', marginTop: 4, marginBottom: 8 }}
                    >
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

        <ChartCard
          title="What it costs — and what you got for free"
          subtitle="Lifetime totals the engine already tracks: tax and fees paid, and the state + employer support added along the way."
        >
          <LifetimeTotals appState={state} summary={summary} />
        </ChartCard>

        <ChartCard
          title="Does the draining order change your tax bill?"
          subtitle="Same plan, three ways to sequence which product you spend first — compare the after-tax income, lifetime tax, and when the pot runs out. Switch the active one in Inputs §5."
        >
          <StrategyComparison appState={state} />
        </ChartCard>

        <ChartCard
          title="Spend the pot by your last year, or take a fixed %?"
          subtitle="Same plan, two ways to size each year's draw — amortized lands the pot on zero at your planning age, a fixed rate either leaves a balance or runs dry early. Switch the active one in Inputs §5."
        >
          <WithdrawalModeComparison appState={state} />
        </ChartCard>

        <ChartCard title="Year-by-year snapshot" subtitle="every 5 years">
          <table className="snapshot-table">
            <caption className="sr-only">Year-by-year snapshot every 5 years</caption>
            <thead>
              <tr>
                <th scope="col">Age</th>
                <th scope="col">Phase</th>
                <th scope="col" style={{ textAlign: 'right' }}>
                  Annual invest.
                </th>
                <th scope="col" style={{ textAlign: 'right' }}>
                  Avg mo. invest
                </th>
                <th scope="col" style={{ textAlign: 'right' }}>
                  Gross salary
                </th>
                <th scope="col" style={{ textAlign: 'right' }}>
                  Portfolio
                </th>
                <th scope="col" style={{ textAlign: 'right' }}>
                  Annual draw
                </th>
              </tr>
            </thead>
            <tbody>
              {picked.series.map((pt) => {
                if (pt.age % 5 !== 0 && pt.age !== state.retireAge && pt.age !== state.lifeExp)
                  return null
                const isRet = pt.age >= state.retireAge
                const draw =
                  isRet &&
                  fmt.moneyShort(calc.plannedGrossDrawMonthly(state, summary) * 12, currency)
                const investAnnual = pt.annualInvested
                const investAvgMo = investAnnual != null ? investAnnual / 12 : undefined
                return (
                  <tr key={pt.age}>
                    <td className="num">{pt.age}</td>
                    <td>
                      <span className={`pill ${isRet ? 'pill-info' : 'pill-good'}`}>
                        {isRet ? 'drawdown' : 'accumulating'}
                      </span>
                    </td>
                    <td className="num num-col">
                      {!isRet && investAnnual != null
                        ? fmt.moneyShort(investAnnual, currency)
                        : '—'}
                    </td>
                    <td className="num num-col">
                      {!isRet && investAvgMo != null ? fmt.moneyShort(investAvgMo, currency) : '—'}
                    </td>
                    <td className="num num-col">
                      {!isRet && pt.salaryGrossMonthly != null
                        ? fmt.moneyShort(pt.salaryGrossMonthly, currency)
                        : '—'}
                    </td>
                    <td className="num num-col">{fmt.moneyShort(pt.total, currency)}</td>
                    <td className="num num-col">{draw || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </ChartCard>

        {picked.depletionAge !== null && (
          <div
            className="note-callout"
            role="alert"
            style={{
              borderColor: 'var(--warn-2, #c08642)',
              background: 'var(--warn-1, rgba(192, 134, 66, 0.08))',
            }}
          >
            <strong>Heads up — portfolio depletes at age {picked.depletionAge}.</strong> The current
            withdrawal sequencing leaves you living on the state pension alone from that age. Try a
            more conservative draw, a different sequencing strategy in Inputs §5, or higher
            contributions.
          </div>
        )}

        <div className="note-callout">
          These are projections — markets vary year to year. Not financial advice.
        </div>
      </main>
    </div>
  )
}
