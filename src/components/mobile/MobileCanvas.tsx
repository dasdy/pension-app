import { useMemo, useId, type ReactNode } from 'react'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { MC_PATH_COUNT } from '../../lib/mcConfig'
import { pickAppState, useAppStore } from '../../store/useAppStore'
import { useMonteCarlo } from '../../hooks/useMonteCarlo'
import { EChart } from '../charts/EChart'
import {
  compoundWedgeOption,
  monteCarloOption,
  replacementGaugeOption,
} from '../charts/chartOptions'
import { MobileContribDonut } from './MobileContribDonut'
import { MobileHero } from './MobileHero'
import { MobileSankey } from './MobileSankey'
import { MobileTornado } from './MobileTornado'
import { MobileWaterfall } from './MobileWaterfall'
import { MobileYearList } from './MobileYearList'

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

export function MobileCanvas() {
  const state = useAppStore()
  const tornadoMode = useAppStore((s) => s.tornadoMode)
  const setTornadoMode = useAppStore((s) => s.setTornadoMode)
  const appState = useMemo(() => pickAppState(state), [state])
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  const country = getCountry(appState.countryId)
  const currency = country.currency
  const ratio = calc.replacementRatio(appState, summary)
  const { data: mc, isStale: mcStale } = useMonteCarlo(appState)

  return (
    <div className="m-canvas">
      <div className="m-canvas-inner">
        <MobileHero picked={picked} currency={currency} realMode={appState.realMode} />

        <MobileCard title="Will it be enough?" subtitle="Replacement rate vs. your net pay today.">
          <EChart
            option={replacementGaugeOption(ratio)}
            height={200}
            ariaLabel="Replacement gauge"
          />
        </MobileCard>

        <MobileCard title="The monthly cheque" subtitle="Gross draw → tax → + state → take-home.">
          <MobileWaterfall appState={appState} summary={summary} />
        </MobileCard>

        <MobileCard title="Where it grows to" subtitle="Your contributions vs. compound growth.">
          <EChart
            option={compoundWedgeOption(appState, picked)}
            height={280}
            ariaLabel="Compound wedge"
          />
        </MobileCard>

        <MobileCard title="What you put in" subtitle="Monthly contributions split by product.">
          <MobileContribDonut appState={appState} picked={picked} mode="contributions" />
        </MobileCard>

        <MobileCard title="By product at retirement" subtitle="Where your wealth ends up.">
          <MobileContribDonut appState={appState} picked={picked} mode="retirementFv" />
        </MobileCard>

        <MobileCard
          title="If markets misbehave"
          subtitle={`${MC_PATH_COUNT} simulated futures around your mix.`}
        >
          {mc === null ? (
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
            </div>
          )}
        </MobileCard>

        <MobileCard title="Follow the money" subtitle="Salary → products → monthly income.">
          <MobileSankey appState={appState} summary={summary} />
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
