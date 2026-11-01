import { useId, useMemo } from 'react'
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import { CrisisCostReadout } from '../components/charts/CrisisCostReadout'
import { CrisisPanel } from '../components/charts/CrisisPanel'
import { EChart } from '../components/charts/EChart'
import { IncomeWaterfall } from '../components/charts/IncomeWaterfall'
import { LifeRoadmap } from '../components/charts/LifeRoadmap'
import { MoneyFlowSankey } from '../components/charts/MoneyFlowSankey'
import { PlanSuccessReadout } from '../components/charts/PlanSuccessReadout'
import { EndingWealthReadout } from '../components/charts/EndingWealthReadout'
import { RetirementWealthReadout } from '../components/charts/RetirementWealthReadout'
import { McIncomeReadout } from '../components/charts/McIncomeReadout'
import { CompoundGrowthReadout } from '../components/charts/CompoundGrowthReadout'
import { ThermometerMeter } from '../components/charts/ThermometerMeter'
import { SensitivityTornado } from '../components/charts/SensitivityTornado'
import {
  compoundWedgeOption,
  compoundGrowthSplit,
  contributionsPieOption,
  drawSourceOption,
  endingBalanceHistogramOption,
  monteCarloOption,
  retirementFvPieOption,
  stackedPortfolioOption,
  survivalCurveOption,
} from '../components/charts/chartOptions'
import { GlossaryLink } from '../components/GlossaryLink'
import { ChartCard } from '../components/layout/ChartCard'
import { CalculatorLayout } from '../components/layout/CalculatorLayout'
import { useMonteCarlo } from '../hooks/useMonteCarlo'
import { calc } from '../lib/calc'
import { adequacyMeters } from '../lib/adequacyMeters'
import { getCountry } from '../lib/countries'
import { MC_PATH_COUNT } from '../lib/mcConfig'
import { mcIncomePercentiles } from '../lib/mcIncome'
import { fmt } from '../lib/format'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../store/useAppStore'
import { useTranslation } from 'react-i18next'
import { countryName as resolveCountryName } from '../i18n/countryText'

export function VisualsView() {
  const { t } = useTranslation()
  const introTitleId = useId()
  // Shallow slice → stable reference until a per-country field changes, so async MC results and
  // `mcStale` flips don't invalidate the deterministic `appState`/`summary`/`picked` chain.
  const slice = useAppStore(useShallow(selectCountrySlice))
  const setTornadoMode = useAppStore((s) => s.setTornadoMode)
  const appState = useMemo(() => structuredClone(slice), [slice])
  const tornadoMode = appState.tornadoMode
  const country = getCountry(appState.countryId)
  const countryName = resolveCountryName(t, country)
  const currency = country.currency
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  const { data: mc, isStale: mcStale } = useMonteCarlo(appState)
  const retireBand = mc ? mc.run.bands[mc.run.yearsToRetire] : undefined
  const mcIncome = useMemo(
    () => (retireBand ? mcIncomePercentiles(retireBand, picked) : undefined),
    [retireBand, picked],
  )

  // Memoized chart options — with a stable `appState`/`picked`, these stay cached across MC-result
  // and stale-toggle re-renders, so memoized `<EChart>` skips re-rendering the deterministic charts.
  const contributionsPie = useMemo(() => contributionsPieOption(appState, t), [appState, t])
  const retirementFvPie = useMemo(
    () => retirementFvPieOption(appState, picked, t),
    [appState, picked, t],
  )
  const stackedPortfolioChartOption = useMemo(
    () => stackedPortfolioOption(appState, picked, t),
    [appState, picked, t],
  )
  const compoundWedge = useMemo(() => compoundWedgeOption(appState, picked), [appState, picked])
  const compoundGrowth = useMemo(() => compoundGrowthSplit(appState, picked), [appState, picked])
  const drawSourceChartOption = useMemo(
    () => drawSourceOption(appState, picked, t),
    [appState, picked, t],
  )
  // MC-derived options rebuild only when a fresh worker bundle arrives (dep on `mc`), not on
  // `mcStale` toggles.
  const monteCarloChartOption = useMemo(
    () => (mc ? monteCarloOption(appState, mc.run.bands, summary) : null),
    [appState, mc, summary],
  )
  const survivalChartOption = useMemo(
    () => (mc ? survivalCurveOption(appState, mc.run.depletionAges, mc.run.N) : null),
    [appState, mc],
  )
  const endingBalanceChartOption = useMemo(
    () => (mc ? endingBalanceHistogramOption(appState, mc.run.endingBalances) : null),
    [appState, mc],
  )

  const meters = useMemo(
    () => adequacyMeters(appState, summary, country),
    [appState, summary, country],
  )
  const { modest: lsModest, middle: lsMiddle, comfort: lsComfort } = meters.livingBands

  return (
    <CalculatorLayout inputsSubtitle="every chart updates live">
      <section
        className="card card-pad"
        aria-labelledby={introTitleId}
        style={{
          borderColor: 'var(--hair-2)',
          background: 'linear-gradient(180deg, var(--bg-2), var(--paper))',
        }}
      >
        <header style={{ marginBottom: 12 }}>
          <p className="kpi-label" style={{ margin: 0 }}>
            Different ways to look at the same plan
          </p>
          <h1 id={introTitleId} style={{ fontSize: 18, fontWeight: 600, margin: '4px 0 0' }}>
            Many views, one plan.
          </h1>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
            Each chart answers a different question your future self is asking — scroll down to walk
            through them.
          </p>
        </header>
        <div
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            lineHeight: 1.5,
            borderTop: '1px dashed var(--hair)',
            paddingTop: 12,
            marginBottom: 10,
          }}
        >
          <strong style={{ color: 'var(--ink-2)' }}>What you'll find below</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            <li>
              <strong style={{ color: 'var(--ink)' }}>The shape of your life</strong> — a roadmap of
              the accumulation and drawdown phases on a single timeline.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Composition</strong> — two pies (where today's
              contributions go vs. what each product is worth at retirement) and a Sankey that
              follows {currency.symbol} from salary through products to retirement income.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Accumulation</strong> — a stacked portfolio
              chart over your lifetime and a compound-growth wedge that splits the final pot into
              contributions vs. interest.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Adequacy</strong> — replacement-rate gauge, a{' '}
              {countryName} living-standards band, and an income waterfall showing how the monthly
              cheque actually arrives net of tax.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Risk &amp; levers</strong> — a{' '}
              <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink> fan of {MC_PATH_COUNT}{' '}
              simulated portfolio-balance paths (state pension not included; optional crisis
              windows) and a tornado that ranks which input moves your outcome most.
            </li>
          </ul>
          <div style={{ marginTop: 10 }}>
            <strong style={{ color: 'var(--ink-2)' }}>What varies in simulations</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
              <li>
                <strong style={{ color: 'var(--ink)' }}>
                  <GlossaryLink term="monteCarlo">Monte Carlo</GlossaryLink>
                </strong>{' '}
                draws correlated equity/bonds/cash shocks each working year and grows every product
                by its own factor mix, so diversification shows up in the spread; after retirement
                the whole pot grows at your single return-during-retirement assumption. Optional
                crisis years use fixed shocks instead.
              </li>
              <li>
                <strong style={{ color: 'var(--ink)' }}>Tornado sensitivity</strong> moves one lever
                per row with everything else at baseline, and can contrast your inflation-linked
                contribution vs salary assumptions where relevant.
              </li>
              <li>
                <strong style={{ color: 'var(--ink)' }}>Other charts</strong> are deterministic:
                they use the assumptions you typed in unless you move a slider yourself.
              </li>
            </ul>
          </div>
        </div>
        <div
          style={{
            fontSize: 18,
            fontWeight: 700,
            fontFamily: 'Caveat, cursive',
            color: 'var(--ink)',
          }}
        >
          {appState.realMode
            ? `shown in today's ${currency.symbol} →`
            : `shown in future ${currency.symbol} →`}
        </div>
      </section>

      <ChartCard
        title="Where are you on the road?"
        subtitle="Your financial life as a horizontal track — accumulating, then drawing down."
      >
        <LifeRoadmap state={appState} summary={summary} />
      </ChartCard>

      <div className="chart-split-two">
        <ChartCard
          title="Where does your monthly investment go?"
          subtitle={`Per-product split of your monthly ${currency.symbol} contributions. State bonuses are added on top, not shown in the slices.`}
        >
          <EChart option={contributionsPie} height={280} ariaLabel="Contributions pie" />
        </ChartCard>

        <ChartCard
          title="By product at retirement"
          subtitle={`Per-product split of your projected retirement balance (${appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`})`}
        >
          <EChart
            option={retirementFvPie}
            height={280}
            ariaLabel="Projected retirement balance by product"
          />
        </ChartCard>
      </div>

      <ChartCard
        title="Portfolio over your lifetime"
        subtitle="Stacked balances (left axis) and accumulation flows: avg. monthly invested + gross salary (right axis)."
      >
        <EChart
          option={stackedPortfolioChartOption}
          height={320}
          ariaLabel="Stacked portfolio by age"
        />
      </ChartCard>

      <ChartCard
        title="How much of your retirement pot is just growth?"
        subtitle="Contributions sit at the bottom; everything above is compound interest doing its job."
      >
        <EChart option={compoundWedge} height={340} ariaLabel="Compound wedge" />
        <CompoundGrowthReadout
          {...compoundGrowth}
          realMode={appState.realMode}
          retireAge={appState.retireAge}
          currency={currency}
        />
      </ChartCard>

      <ChartCard
        title="What if markets misbehave?"
        subtitle={`${MC_PATH_COUNT} simulated portfolio-balance paths across your whole life — accumulation, then drawdown. State pension is not in these bands. The dashed deterministic line draws monthly while the bands draw annually, so after retirement it can sit slightly above the median.${
          appState.realMode && mc?.inflationVol
            ? " In today's-money mode each path is deflated by its own simulated inflation while the dashed line uses your average inflation, so with inflation volatility on it need not land on the median."
            : ''
        } The readout below shows how often the portfolio survives to life expectancy.`}
      >
        {mc === null ? (
          <div
            aria-busy="true"
            style={{
              height: 340,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--muted)',
              fontSize: 13,
              background: 'var(--bg-2)',
              border: '1px dashed var(--hair)',
              borderRadius: 6,
            }}
          >
            Simulating {MC_PATH_COUNT} futures…
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            {mcStale && (
              <span
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  zIndex: 1,
                  fontSize: 10,
                  color: 'var(--muted)',
                  background: 'var(--paper)',
                  border: '1px solid var(--hair)',
                  borderRadius: 4,
                  padding: '2px 6px',
                }}
              >
                recalculating…
              </span>
            )}
            <div
              aria-busy={mcStale}
              style={{
                opacity: mcStale ? 0.55 : 1,
                transition: prefersReducedMotion() ? undefined : 'opacity 0.2s ease',
              }}
            >
              {monteCarloChartOption && (
                <EChart
                  option={monteCarloChartOption}
                  height={340}
                  ariaLabel="Monte Carlo fan chart"
                />
              )}
              {mc.swr && (
                <PlanSuccessReadout
                  successRate={mc.run.successRate}
                  medianDepletionAge={mc.run.medianDepletionAge}
                  lifeExp={appState.lifeExp}
                  paths={mc.run.N}
                  maxSafeRate={mc.swr.rate}
                  confidence={mc.swr.confidence}
                  swrPaths={mc.swr.paths}
                  withdrawalMode={appState.withdrawalMode}
                />
              )}
              <CrisisPanel mc={mc.run} />
              {mc.runNoCrisis !== null && (
                <CrisisCostReadout
                  crisis={mc.run}
                  baseline={mc.runNoCrisis}
                  lifeExp={appState.lifeExp}
                />
              )}
            </div>
          </div>
        )}
      </ChartCard>

      {mc !== null && retireBand && (
        <ChartCard
          title={`How big might the pot be at age ${appState.retireAge}?`}
          subtitle={`Spread of the portfolio at the retirement date across the ${mc.run.N} simulated paths — how much uncertainty sits in the starting pot before any drawdown. Portfolio only; the state pension is not in these paths. Shown in ${
            appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`
          }.`}
        >
          <RetirementWealthReadout
            band={retireBand}
            retireAge={appState.retireAge}
            paths={mc.run.N}
            deterministic={picked.portfolio}
            realMode={appState.realMode}
            currency={currency}
          />
        </ChartCard>
      )}

      {mc !== null && mcIncome && (
        <ChartCard
          title="What monthly income might that pot deliver?"
          subtitle={`The same ${mc.run.N} simulated retirement pots translated into monthly income through your draw rule, plus the fixed state-pension floor — the figure you actually plan around. Shown in ${
            appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`
          }.`}
        >
          <McIncomeReadout
            income={mcIncome}
            paths={mc.run.N}
            realMode={appState.realMode}
            currency={currency}
          />
        </ChartCard>
      )}

      {mc !== null && (
        <ChartCard
          title="Will the money still be there at each age?"
          subtitle="Share of the simulated paths whose portfolio still has money left at each retirement age — it ends at the plan-success rate above. Portfolio only; the state pension is not in these paths."
        >
          {survivalChartOption && (
            <EChart
              option={survivalChartOption}
              height={260}
              ariaLabel="Portfolio survival by age"
            />
          )}
        </ChartCard>
      )}

      {mc !== null && (
        <ChartCard
          title={`What might be left at age ${appState.lifeExp}?`}
          subtitle={`Distribution of each simulated path's ending balance — the cushion (or bequest) left after a lifetime of drawdown. Paths that ran the pot dry sit in the red leftmost bar. Portfolio only; the state pension is not in these balances. Shown in ${
            appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`
          }.`}
        >
          {endingBalanceChartOption && (
            <EChart
              option={endingBalanceChartOption}
              height={300}
              ariaLabel="Ending-balance distribution"
            />
          )}
          <EndingWealthReadout
            endingBalances={mc.run.endingBalances}
            realMode={appState.realMode}
            lifeExp={appState.lifeExp}
            currency={currency}
          />
        </ChartCard>
      )}

      <div className="chart-split-two">
        <ChartCard
          title="Will it actually be enough?"
          subtitle={
            appState.realMode
              ? `Two personal yardsticks (today's ${currency.symbol}): your projected income against your net salary, and against your own spending target. Net pay uses the simplified single-person ${countryName} payroll model.`
              : `Two personal yardsticks (future ${currency.symbol}): your projected income against your ${
                  appState.scaleSalaryWithInflation
                    ? 'net salary at retirement'
                    : 'flat nominal net salary'
                }, and against your spending target escalated to that year. Net pay uses the simplified single-person ${countryName} payroll model.`
          }
        >
          <ThermometerMeter {...meters.replacement} />
          <ThermometerMeter {...meters.coverage} />
        </ChartCard>

        <ChartCard
          title={`How does that compare to ${countryName} living standards?`}
          subtitle={
            appState.realMode
              ? `Rough net monthly bands for a single person (today's ${currency.symbol}): tight near a typical pension, green ≈ median-wage territory, blue ≈ comfortable.`
              : 'Same bands escalated to retirement year with your inflation assumption — comparable to the figures on the left.'
          }
        >
          <ThermometerMeter {...meters.living} />
          <div
            className="gauge-footer"
            style={{
              marginTop: 14,
              fontSize: 11,
              color: 'var(--muted)',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '4px 10px',
            }}
          >
            <span>≈ under {fmt.moneyShort(lsModest, currency)} tight</span>
            <span>
              {fmt.moneyShort(lsModest, currency)} – {fmt.moneyShort(lsMiddle, currency)} modest
            </span>
            <span>
              {fmt.moneyShort(lsMiddle, currency)} – {fmt.moneyShort(lsComfort, currency)} middle
            </span>
            <span>{fmt.moneyShort(lsComfort, currency)}+ comfortable</span>
          </div>
        </ChartCard>
      </div>

      <ChartCard
        title="Where does the monthly cheque come from?"
        subtitle="Income waterfall: gross draw → tax → + state pension → take-home."
      >
        <IncomeWaterfall appState={appState} summary={summary} />
      </ChartCard>

      <ChartCard
        title="Which pot funds each year?"
        subtitle={`Monthly draw split by product across retirement (${
          appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`
        }). ${
          appState.withdrawalStrategy === 'proRata'
            ? 'Pro-rata: every product gives the same share each year.'
            : 'Your tax-sequenced strategy drains one wrapper before moving to the next, so the source mix shifts (and a pot can run dry) over time.'
        } State pension is added on top and not shown here.`}
      >
        <EChart option={drawSourceChartOption} height={300} ariaLabel="Draw source by year" />
      </ChartCard>

      <ChartCard
        title="Follow the money"
        subtitle={`Salary → products → retirement income. Flow widths reflect monthly ${currency.symbol}; product labels show totals in and FV at retirement.`}
      >
        <MoneyFlowSankey state={appState} summary={summary} />
      </ChartCard>

      <ChartCard
        title="Which lever moves things most?"
        subtitle="Each row: what happens if one input shifts, holding everything else constant."
      >
        <SensitivityTornado
          appState={appState}
          baseSum={summary}
          tornadoMode={tornadoMode}
          setTornadoMode={setTornadoMode}
          inflationVol={mc?.inflationVol ?? null}
        />
      </ChartCard>

      <div className="note-callout">
        The tornado chart is the most useful view when deciding which input to tweak first — it
        holds everything else steady.
      </div>
    </CalculatorLayout>
  )
}
