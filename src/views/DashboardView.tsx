import { useMemo } from 'react'
import { findBestProductKey } from '../lib/findBestProduct'
import { InfoBtn } from '../components/inputs/InfoBtn'
import { ChartCard } from '../components/layout/ChartCard'
import { LifetimeTotals } from '../components/charts/LifetimeTotals'
import { StrategyComparison } from '../components/charts/StrategyComparison'
import { WithdrawalModeComparison } from '../components/charts/WithdrawalModeComparison'
import { ModeDeltaReadout } from '../components/charts/ModeDeltaReadout'
import { PlanSuccessHeadline } from '../components/charts/PlanSuccessHeadline'
import { BenefitCapGauges } from '../components/charts/BenefitCapGauges'
import { GoalSeekCard } from '../components/dashboard/GoalSeekCard'
import { CalculatorLayout } from '../components/layout/CalculatorLayout'
import { calc } from '../lib/calc'
import { benefitGauges } from '../lib/benefitGauges'
import { modeDelta } from '../lib/modeDelta'
import { getCountry } from '../lib/countries'
import { fmt } from '../lib/format'
import { INFO } from '../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../store/useAppStore'
import { useMonteCarlo } from '../hooks/useMonteCarlo'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'

export function DashboardView() {
  const { t } = useTranslation()
  // Shallow slice → stable reference until a per-country field changes, so the headline-only MC
  // result landing doesn't invalidate the deterministic `appState`/`summary`/`picked` chain.
  const slice = useAppStore(useShallow(selectCountrySlice))
  const setProduct = useAppStore((s) => s.setProduct)
  const appState = useMemo(() => structuredClone(slice), [slice])
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  // Lead the hero with the Monte Carlo plan-success probability. Headline-only run (no SWR search /
  // tornado) keeps this eager, default tab responsive; the worker is torn down on tab switch.
  const { data: mc, isStale: mcStale } = useMonteCarlo(appState, { headlineOnly: true })
  const country = getCountry(appState.countryId)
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
  const bestKey = findBestProductKey(appState, summary)
  const fi = useMemo(() => calc.yearsUntilFI(appState, summary), [appState, summary])
  const coast = useMemo(() => calc.coastFI(appState, summary), [appState, summary])
  const capGauges = useMemo(() => benefitGauges(appState), [appState])

  const tot = Object.values(picked.fvByProduct).reduce((a, b) => a + b, 0)

  return (
    <CalculatorLayout inputsSubtitle="edit anything, everything updates">
      <section
        className="card card-pad-lg"
        style={{
          background: 'linear-gradient(180deg, var(--bg-2), var(--paper))',
          borderColor: 'var(--hair-2)',
        }}
      >
        <PlanSuccessHeadline
          successRate={mc?.run.successRate ?? null}
          medianDepletionAge={mc?.run.medianDepletionAge ?? null}
          lifeExp={appState.lifeExp}
          paths={mc?.run.N ?? 0}
          stale={mcStale}
        />
        <header style={{ marginBottom: 16 }}>
          <h1
            className="kpi-label"
            style={{ fontSize: 'inherit', fontWeight: 'inherit', margin: 0 }}
          >
            Your projected retirement income
          </h1>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 0' }}>
            {depletesAt !== null
              ? appState.realMode
                ? `in today's ${currency.symbol} — holds only until age ${depletesAt}, then the state pension alone`
                : `first retirement year, future ${currency.symbol} — holds until age ${depletesAt}, then the state pension alone`
              : appState.realMode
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
                : appState.realMode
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
                ? appState.fiTargetMode === 'lean'
                  ? 'set necessary expenses first'
                  : 'set spending first'
                : `${fmt.moneyShort(fi.target, currency)} target · ${
                    fi.years === null
                      ? 'not at this rate'
                      : appState.fiTargetMode === 'lean'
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
        <ModeDeltaReadout
          {...modeDelta(summary)}
          realMode={appState.realMode}
          currency={currency}
        />
      </ChartCard>

      {capGauges.length > 0 && (
        <ChartCard
          title="Are you capturing your country benefits?"
          subtitle={`How full your ${tMsg(t, country.nameKey)} deduction and state-bonus caps are at this year's contributions.`}
        >
          <BenefitCapGauges
            rows={capGauges}
            countryName={tMsg(t, country.nameKey)}
            currency={currency}
          />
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
                  {tMsg(t, p.shortNameKey)}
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
            const m = appState.products[p.key]?.monthly ?? 0
            const share = portfolio > 0 ? (fv / portfolio) * 100 : 0
            return (
              <div key={p.key} className={`compare-card ${isBest ? 'best' : ''}`}>
                <div className="compare-card-header" style={{ background: p.accent }}>
                  {tMsg(t, p.shortNameKey)}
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
                  <label
                    htmlFor={`dash-compare-${p.key}-monthly`}
                    style={{ fontSize: 11, color: 'var(--muted)' }}
                  >
                    Monthly
                  </label>
                  <div
                    className="num-wrap"
                    style={{ width: '100%', marginTop: 4, marginBottom: 8 }}
                  >
                    <input
                      id={`dash-compare-${p.key}-monthly`}
                      type="number"
                      value={m}
                      step={100}
                      min={0}
                      onChange={(e) =>
                        setProduct(p.key, 'monthly', parseFloat(e.target.value) || 0)
                      }
                      aria-label={`${tMsg(t, p.shortNameKey)} monthly contribution`}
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
        <LifetimeTotals appState={appState} summary={summary} />
      </ChartCard>

      <ChartCard
        title="Does the draining order change your tax bill?"
        subtitle="Same plan, three ways to sequence which product you spend first — compare the after-tax income, lifetime tax, and when the pot runs out. Switch the active one in Inputs §5."
      >
        <StrategyComparison appState={appState} />
      </ChartCard>

      <ChartCard
        title="Spend the pot by your last year, or take a fixed %?"
        subtitle="Same plan, two ways to size each year's draw — amortized lands the pot on zero at your planning age, a fixed rate either leaves a balance or runs dry early. Switch the active one in Inputs §5."
      >
        <WithdrawalModeComparison appState={appState} />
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
              if (pt.age % 5 !== 0 && pt.age !== appState.retireAge && pt.age !== appState.lifeExp)
                return null
              const isRet = pt.age >= appState.retireAge
              const draw =
                isRet &&
                fmt.moneyShort(calc.plannedGrossDrawMonthly(appState, summary) * 12, currency)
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
                    {!isRet && investAnnual != null ? fmt.moneyShort(investAnnual, currency) : '—'}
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
    </CalculatorLayout>
  )
}
