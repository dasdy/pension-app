import { useId, useMemo } from 'react'
import { CrisisCostReadout } from '../components/charts/CrisisCostReadout'
import { CrisisPanel } from '../components/charts/CrisisPanel'
import { EChart } from '../components/charts/EChart'
import { IncomeWaterfall } from '../components/charts/IncomeWaterfall'
import { LifeRoadmap } from '../components/charts/LifeRoadmap'
import { MoneyFlowSankey } from '../components/charts/MoneyFlowSankey'
import { PlanSuccessReadout } from '../components/charts/PlanSuccessReadout'
import { EndingWealthReadout } from '../components/charts/EndingWealthReadout'
import { RetirementWealthReadout } from '../components/charts/RetirementWealthReadout'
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
import {
  coveragePillClass,
  replacementPillClass,
  replacementVerdictLabel,
} from '../lib/chartVerdicts'
import { getCountry } from '../lib/countries'
import { needsVsIncome } from '../lib/needsVsIncome'
import { cumulativeInflationFactor } from '../lib/inflation'
import { MC_PATH_COUNT } from '../lib/mcConfig'
import { fmt } from '../lib/format'
import { pickAppState, useAppStore } from '../store/useAppStore'

export function VisualsView() {
  const introTitleId = useId()
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const currency = country.currency
  const appState = useMemo(() => pickAppState(state), [state])
  const setTornadoMode = useAppStore((s) => s.setTornadoMode)
  const tornadoMode = useAppStore((s) => s.tornadoMode)
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  const stackedPortfolioChartOption = useMemo(
    () => stackedPortfolioOption(appState, picked),
    [appState, picked],
  )
  const { data: mc, isStale: mcStale } = useMonteCarlo(appState)
  const retireBand = mc ? mc.run.bands[mc.run.yearsToRetire] : undefined

  const baselineNet = calc.baselineNetForReplacement(appState, summary)
  const retIncome = calc.retirementIncomeForRatio(appState, summary)
  const ratio = calc.replacementRatio(appState, summary)
  const needsCover = needsVsIncome(appState, summary)

  const bandsInfl = appState.realMode
    ? 1
    : cumulativeInflationFactor(appState, country, summary.yearsToRetire)
  const bands = country.livingStandardsMonthly
  const lsModest = bands.modest * bandsInfl
  const lsMiddle = bands.middle * bandsInfl
  const lsComfort = bands.comfortable * bandsInfl
  const lsCeiling = bands.ceiling * bandsInfl
  // Same headroom as the old radial gauge so the marker never pins to the far edge.
  const lsMax = Math.max(lsCeiling, retIncome * 1.12, lsComfort * 1.05)
  const lsBand =
    retIncome < lsModest
      ? { name: 'Tight', cls: 'pill-bad' }
      : retIncome < lsMiddle
        ? { name: 'Modest', cls: 'pill-warn' }
        : retIncome < lsComfort
          ? { name: 'Middle', cls: 'pill-good' }
          : { name: 'Comfortable', cls: 'pill-info' }

  const replLabel = appState.realMode
    ? 'vs net salary today'
    : appState.scaleSalaryWithInflation
      ? 'vs net salary at retirement'
      : 'vs net salary (flat nominal)'

  const moneyLabel = appState.realMode ? "today's money" : `future ${currency.symbol}`
  const needWord = needsCover.basis === 'lean' ? 'necessary spending' : "today's lifestyle"
  const covPct = Math.round(needsCover.coverageRatio * 100)
  const coverageNote =
    needsCover.need <= 0
      ? 'Set a spending target in the inputs to see whether your plan covers it.'
      : needsCover.coversNeed
        ? `Covers your ${needWord} with ${fmt.moneyShort(needsCover.surplus, currency)}/mo to spare (${moneyLabel}).`
        : `Falls ${fmt.moneyShort(-needsCover.surplus, currency)}/mo short of your ${needWord} (${moneyLabel}).`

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
              {country.name} living-standards band, and an income waterfall showing how the monthly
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
          <EChart
            option={contributionsPieOption(appState)}
            height={280}
            ariaLabel="Contributions pie"
          />
        </ChartCard>

        <ChartCard
          title="By product at retirement"
          subtitle={`Per-product split of your projected retirement balance (${appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`})`}
        >
          <EChart
            option={retirementFvPieOption(appState, picked)}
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
        <EChart
          option={compoundWedgeOption(appState, picked)}
          height={340}
          ariaLabel="Compound wedge"
        />
        <CompoundGrowthReadout
          {...compoundGrowthSplit(appState, picked)}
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
              style={{ opacity: mcStale ? 0.55 : 1, transition: 'opacity 0.2s ease' }}
            >
              <EChart
                option={monteCarloOption(appState, mc.run.bands, summary)}
                height={340}
                ariaLabel="Monte Carlo fan chart"
              />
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

      {mc !== null && (
        <ChartCard
          title="Will the money still be there at each age?"
          subtitle="Share of the simulated paths whose portfolio still has money left at each retirement age — it ends at the plan-success rate above. Portfolio only; the state pension is not in these paths."
        >
          <EChart
            option={survivalCurveOption(appState, mc.run.depletionAges, mc.run.N)}
            height={260}
            ariaLabel="Portfolio survival by age"
          />
        </ChartCard>
      )}

      {mc !== null && (
        <ChartCard
          title={`What might be left at age ${appState.lifeExp}?`}
          subtitle={`Distribution of each simulated path's ending balance — the cushion (or bequest) left after a lifetime of drawdown. Paths that ran the pot dry sit in the red leftmost bar. Portfolio only; the state pension is not in these balances. Shown in ${
            appState.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`
          }.`}
        >
          <EChart
            option={endingBalanceHistogramOption(appState, mc.run.endingBalances)}
            height={300}
            ariaLabel="Ending-balance distribution"
          />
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
              ? `Two personal yardsticks (today's ${currency.symbol}): your projected income against your net salary, and against your own spending target. Net pay uses the simplified single-person ${country.name} payroll model.`
              : `Two personal yardsticks (future ${currency.symbol}): your projected income against your ${
                  appState.scaleSalaryWithInflation
                    ? 'net salary at retirement'
                    : 'flat nominal net salary'
                }, and against your spending target escalated to that year. Net pay uses the simplified single-person ${country.name} payroll model.`
          }
        >
          <ThermometerMeter
            label={replLabel}
            marker={Math.min(1, ratio)}
            segments={[
              { end: 0.4, color: '#c14e26' },
              { end: 0.65, color: '#d9a441' },
              { end: 0.85, color: '#6b8e4e' },
              { end: 1, color: '#4a6b8a' },
            ]}
            pill={{ text: `${Math.round(ratio * 100)}%`, className: replacementPillClass(ratio) }}
            note={`${replacementVerdictLabel(ratio)} — ${fmt.moneyShort(
              retIncome,
              currency,
            )}/mo vs ${fmt.moneyShort(baselineNet, currency)} net.`}
            ariaLabel={`Replacement rate ${Math.round(ratio * 100)} percent of net salary`}
          />
          <ThermometerMeter
            label="vs your spending target"
            marker={Math.min(1, needsCover.coverageRatio / 2)}
            segments={[
              { end: 0.5, color: '#c14e26' },
              { end: 0.6, color: '#6b8e4e' },
              { end: 1, color: '#4a6b8a' },
            ]}
            pill={
              needsCover.need > 0
                ? {
                    text: `${covPct}% covered`,
                    className: coveragePillClass(needsCover.coverageRatio),
                  }
                : undefined
            }
            note={coverageNote}
            ariaLabel={`Spending coverage ${covPct} percent of your target`}
          />
        </ChartCard>

        <ChartCard
          title={`How does that compare to ${country.name} living standards?`}
          subtitle={
            appState.realMode
              ? `Rough net monthly bands for a single person (today's ${currency.symbol}): tight near a typical pension, green ≈ median-wage territory, blue ≈ comfortable.`
              : 'Same bands escalated to retirement year with your inflation assumption — comparable to the figures on the left.'
          }
        >
          <ThermometerMeter
            label="your projected income"
            marker={Math.min(1, retIncome / lsMax)}
            segments={[
              { end: lsModest / lsMax, color: '#c14e26' },
              { end: lsMiddle / lsMax, color: '#d9a441' },
              { end: lsComfort / lsMax, color: '#6b8e4e' },
              { end: 1, color: '#4a6b8a' },
            ]}
            pill={{ text: lsBand.name, className: lsBand.cls }}
            note={`${fmt.moneyShort(retIncome, currency)}/mo lands in the ${lsBand.name.toLowerCase()} band.`}
            ariaLabel={`Projected income ${fmt.moneyShort(retIncome, currency)} is in the ${
              lsBand.name
            } band`}
          />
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
        <EChart
          option={drawSourceOption(appState, picked)}
          height={300}
          ariaLabel="Draw source by year"
        />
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
