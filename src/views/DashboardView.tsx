import { useMemo } from 'react'
import { findBestProductKey } from '../lib/findBestProduct'
import { InfoBtn } from '../components/inputs/InfoBtn'
import { NumInput } from '../components/inputs/NumInput'
import { ChartCard } from '../components/layout/ChartCard'
import { LifetimeTotals } from '../components/charts/LifetimeTotals'
import { StrategyComparison } from '../components/charts/StrategyComparison'
import { WithdrawalModeComparison } from '../components/charts/WithdrawalModeComparison'
import { ModeDeltaReadout } from '../components/charts/ModeDeltaReadout'
import { PlanSuccessHeadline } from '../components/charts/PlanSuccessHeadline'
import { ResultsAnnouncer } from '../components/ResultsAnnouncer'
import { BenefitCapGauges } from '../components/charts/BenefitCapGauges'
import { GoalSeekCard } from '../components/dashboard/GoalSeekCard'
import { CalculatorLayout } from '../components/layout/CalculatorLayout'
import { GlossaryHtml } from '../components/GlossaryHtml'
import { calc } from '../lib/calc'
import { ageConflict } from '../lib/ageBounds'
import { tMsg } from '../i18n/msg'
import { benefitGauges } from '../lib/benefitGauges'
import { modeDelta } from '../lib/modeDelta'
import { getCountry } from '../lib/countries'
import { accentHeader } from '../lib/contrast'
import { fmt } from '../lib/format'
import { INFO } from '../lib/info'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../store/useAppStore'
import { useMonteCarlo } from '../hooks/useMonteCarlo'
import { useTranslation } from 'react-i18next'
import { countryName, productShortName } from '../i18n/countryText'

export function DashboardView() {
  const { t } = useTranslation(['common', 'dashboard', 'inputs'])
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
  const symbol = currency.symbol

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
  // The store keeps ages ordered, so this is a last line of defence: a contradictory plan must
  // say so rather than show a success rate.
  const conflict = ageConflict(appState)

  return (
    <CalculatorLayout inputsSubtitle={t('inputs:panel.subtitle')}>
      <section
        className="card card-pad-lg"
        style={{
          background: 'linear-gradient(180deg, var(--bg-2), var(--paper))',
          borderColor: 'var(--hair-2)',
        }}
      >
        <ResultsAnnouncer
          successRate={conflict ? null : (mc?.run.successRate ?? null)}
          monthlyTotal={picked.total}
          depletionAge={picked.depletionAge}
          stale={mcStale}
          currency={currency}
        />
        {conflict ? (
          <p className="plan-conflict" role="alert">
            {tMsg(t, conflict)}
          </p>
        ) : (
          <PlanSuccessHeadline
            successRate={mc?.run.successRate ?? null}
            medianDepletionAge={mc?.run.medianDepletionAge ?? null}
            lifeExp={appState.lifeExp}
            paths={mc?.run.N ?? 0}
            stale={mcStale}
            statePension={fromState > 0 ? fmt.money(fromState, currency) : null}
          />
        )}
        <header style={{ marginBottom: 16 }}>
          <h1
            className="kpi-label"
            style={{ fontSize: 'inherit', fontWeight: 'inherit', margin: 0 }}
          >
            {t('dashboard:hero.title')}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: '4px 0 0' }}>
            {depletesAt !== null
              ? appState.realMode
                ? t('dashboard:hero.basisRealDepletes', { symbol, age: depletesAt })
                : t('dashboard:hero.basisNominalDepletes', { symbol, age: depletesAt })
              : appState.realMode
                ? t('dashboard:hero.basisReal', { symbol })
                : t('dashboard:hero.basisNominal', { symbol })}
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
            <dt className="kpi-label">{t('dashboard:kpi.total')}</dt>
            <dd className="kpi-value big" style={{ margin: 0 }}>
              {fmt.money(ttl, currency)}
            </dd>
            <dd className="kpi-sub" style={{ margin: 0 }}>
              {depletesAt !== null
                ? t('dashboard:kpi.totalSubDepletes', { age: depletesAt })
                : appState.realMode
                  ? t('dashboard:kpi.totalSubReal')
                  : t('dashboard:kpi.totalSubNominal')}
            </dd>
          </div>
          <div>
            <dt className="kpi-label">{t('dashboard:kpi.fromInvestments')}</dt>
            <dd className="kpi-value" style={{ margin: 0 }}>
              {fmt.money(fromInv, currency)}
            </dd>
            <dd className="kpi-sub" style={{ margin: 0 }}>
              {t('dashboard:kpi.pctOfTotal', {
                pct: fmt.decimal((fromInv / ttl) * 100 || 0, 0, currency.locale),
              })}
            </dd>
          </div>
          <div>
            <dt className="kpi-label">{t('dashboard:kpi.fromState')}</dt>
            <dd className="kpi-value" style={{ margin: 0 }}>
              {fmt.money(fromState, currency)}
            </dd>
            <dd className="kpi-sub" style={{ margin: 0 }}>
              {t('dashboard:kpi.pctOfTotal', {
                pct: fmt.decimal((fromState / ttl) * 100 || 0, 0, currency.locale),
              })}
            </dd>
          </div>
          <div>
            <dt className="kpi-label">{t('figures.portfolioAtRetirement')}</dt>
            <dd className="kpi-value" style={{ margin: 0 }}>
              {fmt.moneyShort(portfolio, currency)}
            </dd>
            <dd className="kpi-sub" style={{ margin: 0 }}>
              {t('dashboard:kpi.retirementYears', { count: summary.yearsInRetirement })}
            </dd>
          </div>
          <div>
            <dt className="kpi-label">
              {t('dashboard:kpi.fiYears')}
              <InfoBtn info={INFO.fi} />
            </dt>
            <dd className="kpi-value" style={{ margin: 0 }}>
              {fi.years === null ? '—' : t('dashboard:kpi.years', { count: fi.years })}
            </dd>
            <dd className="kpi-sub" style={{ margin: 0 }}>
              {fi.target <= 0
                ? t(
                    appState.fiTargetMode === 'lean'
                      ? 'dashboard:kpi.fiSetNecessary'
                      : 'dashboard:kpi.fiSetSpending',
                  )
                : t(
                    fi.years === null
                      ? 'dashboard:kpi.fiTargetUnreachable'
                      : appState.fiTargetMode === 'lean'
                        ? 'dashboard:kpi.fiTargetLean'
                        : 'dashboard:kpi.fiTargetLifestyle',
                    { target: fmt.moneyShort(fi.target, currency) },
                  )}
            </dd>
            {fi.target > 0 && (
              <dd className="kpi-sub" style={{ margin: '2px 0 0' }}>
                <span style={{ fontWeight: 600 }}>{t('dashboard:kpi.coast')}</span>{' '}
                {coast.reached
                  ? t('dashboard:kpi.coastReached', { age: coast.age })
                  : t('dashboard:kpi.coastNotYet')}
                <InfoBtn info={INFO.coastFi} />
              </dd>
            )}
          </div>
        </dl>
      </section>

      <GoalSeekCard />

      <ChartCard
        title={t('dashboard:modeDelta.title')}
        subtitle={t('dashboard:modeDelta.subtitle', { symbol })}
      >
        <ModeDeltaReadout
          {...modeDelta(summary)}
          realMode={appState.realMode}
          currency={currency}
        />
      </ChartCard>

      {capGauges.length > 0 && (
        <ChartCard
          title={t('dashboard:benefitCaps.title')}
          subtitle={t('dashboard:benefitCaps.subtitle', { country: countryName(t, country) })}
        >
          <BenefitCapGauges
            rows={capGauges}
            countryName={countryName(t, country)}
            currency={currency}
          />
        </ChartCard>
      )}

      <ChartCard
        title={t('dashboard:byProduct.title')}
        subtitle={t('dashboard:byProduct.subtitle')}
      >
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
                  {productShortName(t, p)}
                </span>
                <span className="num">
                  {fmt.moneyShort(v, currency)} · {fmt.pct(pct, 0, currency.locale)}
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

      <ChartCard title={t('dashboard:compare.title')} subtitle={t('dashboard:compare.subtitle')}>
        <div className="compare-grid">
          {country.products.map((p) => {
            const isBest = p.key === bestKey
            const fv = picked.fvByProduct[p.key] ?? 0
            const m = appState.products[p.key]?.monthly ?? 0
            const share = portfolio > 0 ? (fv / portfolio) * 100 : 0
            return (
              <div key={p.key} className={`compare-card ${isBest ? 'best' : ''}`}>
                <div className="compare-card-header" style={accentHeader(p.accent)}>
                  {productShortName(t, p)}
                </div>
                <div className="compare-card-body">
                  {isBest && (
                    <div className="compare-badge" title={t('dashboard:compare.bestTitle')}>
                      {t('dashboard:compare.best')}
                    </div>
                  )}
                  <label
                    htmlFor={`dash-compare-${p.key}-monthly`}
                    style={{ fontSize: 12, color: 'var(--muted)' }}
                  >
                    {t('figures.monthly')}
                  </label>
                  <div className="compare-num">
                    <NumInput
                      id={`dash-compare-${p.key}-monthly`}
                      value={m}
                      onChange={(v) => setProduct(p.key, 'monthly', v)}
                      step={100}
                      min={0}

                      ariaLabel={t('dashboard:compare.monthlyAria', {
                        product: productShortName(t, p),
                      })}
                    />
                  </div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                    {t('dashboard:compare.atRetirement')}
                  </div>
                  <div className="num" style={{ fontWeight: 600 }}>
                    {fmt.moneyShort(fv, currency)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {t('dashboard:compare.shareOfPortfolio', {
                      pct: fmt.decimal(share, 0, currency.locale),
                    })}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </ChartCard>

      <ChartCard title={t('dashboard:lifetime.title')} subtitle={t('dashboard:lifetime.subtitle')}>
        <LifetimeTotals appState={appState} summary={summary} />
      </ChartCard>

      <ChartCard title={t('dashboard:strategy.title')} subtitle={t('dashboard:strategy.subtitle')}>
        <StrategyComparison appState={appState} />
      </ChartCard>

      <ChartCard title={t('dashboard:sizing.title')} subtitle={t('dashboard:sizing.subtitle')}>
        <WithdrawalModeComparison appState={appState} />
      </ChartCard>

      <ChartCard title={t('dashboard:snapshot.title')} subtitle={t('dashboard:snapshot.subtitle')}>
        <table className="snapshot-table">
          <caption className="sr-only">{t('dashboard:snapshot.caption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('dashboard:snapshot.age')}</th>
              <th scope="col">{t('dashboard:snapshot.phase')}</th>
              <th scope="col" style={{ textAlign: 'right' }}>
                {t('dashboard:snapshot.annualInvest')}
              </th>
              <th scope="col" style={{ textAlign: 'right' }}>
                {t('dashboard:snapshot.avgMonthlyInvest')}
              </th>
              <th scope="col" style={{ textAlign: 'right' }}>
                {t('dashboard:snapshot.grossSalary')}
              </th>
              <th scope="col" style={{ textAlign: 'right' }}>
                {t('dashboard:snapshot.portfolio')}
              </th>
              <th scope="col" style={{ textAlign: 'right' }}>
                {t('dashboard:snapshot.annualDraw')}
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
                      {t(isRet ? 'phase.drawdown' : 'phase.accumulating')}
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
        <div className="note-callout is-warn">
          <GlossaryHtml html={t('dashboard:depletionHtml', { age: picked.depletionAge })} />
        </div>
      )}

      <div className="note-callout">{t('dashboard:disclaimer')}</div>
    </CalculatorLayout>
  )
}
