import { useMemo, useId, type ReactNode } from 'react'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { MC_PATH_COUNT } from '../../lib/mcConfig'
import { adequacyMeters } from '../../lib/adequacyMeters'
import { benefitGauges } from '../../lib/benefitGauges'
import { modeDelta } from '../../lib/modeDelta'
import { fmt } from '../../lib/format'
import { pickAppState, useAppStore } from '../../store/useAppStore'
import { useMonteCarlo } from '../../hooks/useMonteCarlo'
import { EChart } from '../charts/EChart'
import {
  compoundWedgeOption,
  compoundGrowthSplit,
  drawSourceOption,
  endingBalanceHistogramOption,
  monteCarloOption,
  stackedPortfolioOption,
  survivalCurveOption,
} from '../charts/chartOptions'
import { ThermometerMeter } from '../charts/ThermometerMeter'
import { CompoundGrowthReadout } from '../charts/CompoundGrowthReadout'
import { PlanSuccessReadout } from '../charts/PlanSuccessReadout'
import { CrisisPanel } from '../charts/CrisisPanel'
import { CrisisCostReadout } from '../charts/CrisisCostReadout'
import { RetirementWealthReadout } from '../charts/RetirementWealthReadout'
import { EndingWealthReadout } from '../charts/EndingWealthReadout'
import { BenefitCapGauges } from '../charts/BenefitCapGauges'
import { ModeDeltaReadout } from '../charts/ModeDeltaReadout'
import { LifetimeTotals } from '../charts/LifetimeTotals'
import { StrategyComparison } from '../charts/StrategyComparison'
import { WithdrawalModeComparison } from '../charts/WithdrawalModeComparison'
import { GoalSeekCard } from '../dashboard/GoalSeekCard'
import { MobileContribDonut } from './MobileContribDonut'
import { MobileHero } from './MobileHero'
import { MobileRoadmap } from './MobileRoadmap'
import { MobileSankey } from './MobileSankey'
import { MobileTornado } from './MobileTornado'
import { MobileWaterfall } from './MobileWaterfall'
import { MobileYearList } from './MobileYearList'

function MobileSection({ title }: { title: string }) {
  return (
    <div className="m-section" role="separator" aria-label={title}>
      <span className="m-section-label">{title}</span>
    </div>
  )
}

function MobileCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  const id = useId()
  return (
    <section className="m-card" aria-labelledby={id}>
      <header className="m-card-head">
        <h2 id={id} className="m-card-title">
          {title}
        </h2>
        {subtitle ? <p className="m-card-sub">{subtitle}</p> : null}
      </header>
      <div>{children}</div>
    </section>
  )
}

const MC_LOADING = (
  <div
    aria-busy="true"
    style={{
      height: 240,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'var(--muted)',
      fontSize: 13,
    }}
  >
    Simulating {MC_PATH_COUNT} futures…
  </div>
)

export function MobileCanvas() {
  const state = useAppStore()
  const tornadoMode = useAppStore((s) => s.tornadoMode)
  const setTornadoMode = useAppStore((s) => s.setTornadoMode)
  const appState = useMemo(() => pickAppState(state), [state])
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  const country = getCountry(appState.countryId)
  const currency = country.currency
  const meters = useMemo(
    () => adequacyMeters(appState, summary, country),
    [appState, summary, country],
  )
  const capGauges = useMemo(() => benefitGauges(appState), [appState])
  const { data: mc, isStale: mcStale } = useMonteCarlo(appState)
  const retireBand = mc ? mc.run.bands[mc.run.yearsToRetire] : undefined

  return (
    <div className="m-canvas">
      <div className="m-canvas-inner">
        <MobileHero picked={picked} currency={currency} realMode={appState.realMode} />

        <MobileSection title="Will it be enough?" />

        <MobileCard
          title="Replacement rate & spending"
          subtitle="Your projected income against your net pay today and your own spending target."
        >
          <ThermometerMeter {...meters.replacement} />
          <ThermometerMeter {...meters.coverage} />
        </MobileCard>

        <MobileCard
          title={`Versus ${country.name} living standards`}
          subtitle="Where your projected income lands among typical retirement bands."
        >
          <ThermometerMeter {...meters.living} />
          <div
            className="gauge-footer"
            style={{
              marginTop: 14,
              fontSize: 11,
              color: 'var(--muted)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '4px 10px',
            }}
          >
            <span>under {fmt.moneyShort(meters.livingBands.modest, currency)} tight</span>
            <span>
              {fmt.moneyShort(meters.livingBands.modest, currency)} –{' '}
              {fmt.moneyShort(meters.livingBands.middle, currency)} modest
            </span>
            <span>
              {fmt.moneyShort(meters.livingBands.middle, currency)} –{' '}
              {fmt.moneyShort(meters.livingBands.comfort, currency)} middle
            </span>
            <span>{fmt.moneyShort(meters.livingBands.comfort, currency)}+ comfortable</span>
          </div>
        </MobileCard>

        <MobileCard title="The monthly cheque" subtitle="Gross draw → tax → + state → take-home.">
          <MobileWaterfall appState={appState} summary={summary} />
        </MobileCard>

        <MobileSection title="Where it goes" />

        <MobileCard title="What you put in" subtitle="Monthly contributions split by product.">
          <MobileContribDonut appState={appState} picked={picked} mode="contributions" />
        </MobileCard>

        <MobileCard title="By product at retirement" subtitle="Where your wealth ends up.">
          <MobileContribDonut appState={appState} picked={picked} mode="retirementFv" />
        </MobileCard>

        <MobileCard title="Follow the money" subtitle="Salary → products → monthly income.">
          <MobileSankey appState={appState} summary={summary} />
        </MobileCard>

        <MobileSection title="How it grows" />

        <MobileCard
          title="Where are you on the road?"
          subtitle="Your financial life as a journey — accumulating, then drawing down."
        >
          <MobileRoadmap appState={appState} summary={summary} picked={picked} />
        </MobileCard>

        <MobileCard
          title="Portfolio over your lifetime"
          subtitle="Stacked balances by age, with accumulation flows."
        >
          <EChart
            option={stackedPortfolioOption(appState, picked)}
            height={260}
            ariaLabel="Stacked portfolio by age"
          />
        </MobileCard>

        <MobileCard title="Where it grows to" subtitle="Your contributions vs. compound growth.">
          <EChart
            option={compoundWedgeOption(appState, picked)}
            height={280}
            ariaLabel="Compound wedge"
          />
          <CompoundGrowthReadout
            {...compoundGrowthSplit(appState, picked)}
            realMode={appState.realMode}
            retireAge={appState.retireAge}
            currency={currency}
          />
        </MobileCard>

        <MobileSection title="If markets misbehave" />

        <MobileCard
          title="What if markets misbehave?"
          subtitle={`${MC_PATH_COUNT} simulated futures around your mix. State pension not included.`}
        >
          {mc === null ? (
            MC_LOADING
          ) : (
            <div
              aria-busy={mcStale}
              style={{ opacity: mcStale ? 0.55 : 1, transition: 'opacity 0.2s ease' }}
            >
              <EChart
                option={monteCarloOption(appState, mc.run.bands, summary)}
                height={260}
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
          )}
        </MobileCard>

        {mc !== null && retireBand && (
          <MobileCard
            title={`How big might the pot be at age ${appState.retireAge}?`}
            subtitle={`Spread of the portfolio at retirement across the ${mc.run.N} paths.`}
          >
            <RetirementWealthReadout
              band={retireBand}
              retireAge={appState.retireAge}
              paths={mc.run.N}
              deterministic={picked.portfolio}
              realMode={appState.realMode}
              currency={currency}
            />
          </MobileCard>
        )}

        {mc !== null && (
          <MobileCard
            title="Will the money still be there?"
            subtitle="Share of paths whose portfolio still has money at each retirement age."
          >
            <EChart
              option={survivalCurveOption(appState, mc.run.depletionAges, mc.run.N)}
              height={220}
              ariaLabel="Portfolio survival by age"
            />
          </MobileCard>
        )}

        {mc !== null && (
          <MobileCard
            title={`What might be left at age ${appState.lifeExp}?`}
            subtitle="Distribution of each path's ending balance. Paths that ran dry sit in the red bar."
          >
            <EChart
              option={endingBalanceHistogramOption(appState, mc.run.endingBalances)}
              height={240}
              ariaLabel="Ending-balance distribution"
            />
            <EndingWealthReadout
              endingBalances={mc.run.endingBalances}
              realMode={appState.realMode}
              lifeExp={appState.lifeExp}
              currency={currency}
            />
          </MobileCard>
        )}

        <MobileSection title="Income & levers" />

        <MobileCard
          title="Which pot funds each year?"
          subtitle="Monthly draw split by product across retirement. State pension added on top."
        >
          <EChart
            option={drawSourceOption(appState, picked)}
            height={240}
            ariaLabel="Draw source by year"
          />
        </MobileCard>

        <MobileCard
          title="Which lever moves things most?"
          subtitle="What shifts your outcome if one input changes."
        >
          <MobileTornado
            appState={appState}
            baseSum={summary}
            tornadoMode={tornadoMode}
            setTornadoMode={setTornadoMode}
            inflationVol={mc?.inflationVol ?? null}
          />
        </MobileCard>

        <MobileSection title="Benefits & costs" />

        <GoalSeekCard />

        {capGauges.length > 0 && (
          <MobileCard
            title="Are you capturing your country benefits?"
            subtitle={`How full your ${country.name} deduction and state-bonus caps are.`}
          >
            <BenefitCapGauges rows={capGauges} countryName={country.name} currency={currency} />
          </MobileCard>
        )}

        <MobileCard
          title="Today's money or future money?"
          subtitle="The same plan in both bases, side by side."
        >
          <div className="m-scroll-x">
            <ModeDeltaReadout
              {...modeDelta(summary)}
              realMode={appState.realMode}
              currency={currency}
            />
          </div>
        </MobileCard>

        <MobileCard
          title="What it costs — and what you got free"
          subtitle="Lifetime tax and fees paid, and the state + employer support added along the way."
        >
          <LifetimeTotals appState={appState} summary={summary} />
        </MobileCard>

        <MobileCard
          title="Does the draining order change your tax bill?"
          subtitle="Three ways to sequence which product you spend first. Switch the active one in inputs."
        >
          <div className="m-scroll-x">
            <StrategyComparison appState={appState} />
          </div>
        </MobileCard>

        <MobileCard
          title="Spend the pot, or take a fixed %?"
          subtitle="Two ways to size each year's draw. Switch the active one in inputs."
        >
          <div className="m-scroll-x">
            <WithdrawalModeComparison appState={appState} />
          </div>
        </MobileCard>

        <MobileSection title="Year by year" />

        <MobileCard title="Year by year" subtitle="Portfolio across the whole plan.">
          <MobileYearList appState={appState} summary={summary} picked={picked} />
        </MobileCard>

        <div
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            padding: '8px 4px',
            lineHeight: 1.5,
          }}
        >
          These are projections — markets vary year to year. Not financial advice.
        </div>
      </div>
    </div>
  )
}
