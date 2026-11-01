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
import { basisLabel } from '../components/charts/chartOptions/_shared'
import { GlossaryHtml } from '../components/GlossaryHtml'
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
  const { t } = useTranslation(['common', 'charts', 'dashboard'])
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
  const symbol = currency.symbol
  const basis = basisLabel(t, appState.realMode, symbol)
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
  const compoundWedge = useMemo(
    () => compoundWedgeOption(appState, picked, t),
    [appState, picked, t],
  )
  const compoundGrowth = useMemo(() => compoundGrowthSplit(appState, picked), [appState, picked])
  const drawSourceChartOption = useMemo(
    () => drawSourceOption(appState, picked, t),
    [appState, picked, t],
  )
  // MC-derived options rebuild only when a fresh worker bundle arrives (dep on `mc`), not on
  // `mcStale` toggles.
  const monteCarloChartOption = useMemo(
    () => (mc ? monteCarloOption(appState, mc.run.bands, summary, t) : null),
    [appState, mc, summary, t],
  )
  const survivalChartOption = useMemo(
    () => (mc ? survivalCurveOption(appState, mc.run.depletionAges, mc.run.N, t) : null),
    [appState, mc, t],
  )
  const endingBalanceChartOption = useMemo(
    () => (mc ? endingBalanceHistogramOption(appState, mc.run.endingBalances, t) : null),
    [appState, mc, t],
  )

  const meters = useMemo(
    () => adequacyMeters(appState, summary, getCountry(appState.countryId)),
    [appState, summary],
  )
  const { modest: lsModest, middle: lsMiddle, comfort: lsComfort } = meters.livingBands

  return (
    <CalculatorLayout inputsSubtitle={t('charts:visuals.inputsSubtitle')}>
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
            {t('charts:visuals.kicker')}
          </p>
          <h1 id={introTitleId} style={{ fontSize: 18, fontWeight: 600, margin: '4px 0 0' }}>
            {t('charts:visuals.title')}
          </h1>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
            {t('charts:visuals.lede')}
          </p>
        </header>
        <div
          className="visuals-intro"
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            lineHeight: 1.5,
            borderTop: '1px dashed var(--hair)',
            paddingTop: 12,
            marginBottom: 10,
          }}
        >
          <strong style={{ color: 'var(--ink-2)' }}>{t('charts:visuals.findBelow')}</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            <li>
              <GlossaryHtml html={t('charts:visuals.find.roadmapHtml')} />
            </li>
            <li>
              <GlossaryHtml html={t('charts:visuals.find.compositionHtml', { symbol })} />
            </li>
            <li>
              <GlossaryHtml html={t('charts:visuals.find.accumulationHtml')} />
            </li>
            <li>
              <GlossaryHtml
                html={t('charts:visuals.find.adequacyHtml', { country: countryName })}
              />
            </li>
            <li>
              <GlossaryHtml html={t('charts:visuals.find.riskHtml', { count: MC_PATH_COUNT })} />
            </li>
          </ul>
          <div style={{ marginTop: 10 }}>
            <strong style={{ color: 'var(--ink-2)' }}>{t('charts:visuals.variesTitle')}</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
              <li>
                <GlossaryHtml html={t('charts:visuals.varies.monteCarloHtml')} />
              </li>
              <li>
                <GlossaryHtml html={t('charts:visuals.varies.tornadoHtml')} />
              </li>
              <li>
                <GlossaryHtml html={t('charts:visuals.varies.otherHtml')} />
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
            ? t('charts:visuals.shownToday', { symbol })
            : t('charts:visuals.shownFuture', { symbol })}
        </div>
      </section>

      <ChartCard
        title={t('charts:visuals.roadmap.title')}
        subtitle={t('charts:visuals.roadmap.subtitle')}
      >
        <LifeRoadmap state={appState} summary={summary} />
      </ChartCard>

      <div className="chart-split-two">
        <ChartCard
          title={t('charts:visuals.contribPie.title')}
          subtitle={t('charts:visuals.contribPie.subtitle', { symbol })}
        >
          <EChart
            option={contributionsPie}
            height={280}
            ariaLabel={t('charts:visuals.contribPie.aria')}
          />
        </ChartCard>

        <ChartCard
          title={t('dashboard:byProduct.title')}
          subtitle={t('charts:visuals.fvPie.subtitle', { basis })}
        >
          <EChart
            option={retirementFvPie}
            height={280}
            ariaLabel={t('charts:visuals.fvPie.aria')}
          />
        </ChartCard>
      </div>

      <ChartCard
        title={t('charts:visuals.stacked.title')}
        subtitle={t('charts:visuals.stacked.subtitle')}
      >
        <EChart
          option={stackedPortfolioChartOption}
          height={320}
          ariaLabel={t('charts:visuals.stacked.aria')}
        />
      </ChartCard>

      <ChartCard
        title={t('charts:visuals.wedge.title')}
        subtitle={t('charts:visuals.wedge.subtitle')}
      >
        <EChart option={compoundWedge} height={340} ariaLabel={t('charts:visuals.wedge.aria')} />
        <CompoundGrowthReadout
          {...compoundGrowth}
          realMode={appState.realMode}
          retireAge={appState.retireAge}
          currency={currency}
        />
      </ChartCard>

      <ChartCard
        title={t('charts:visuals.mc.title')}
        subtitle={
          appState.realMode && mc?.inflationVol
            ? t('charts:visuals.mc.subtitleInflVol', { count: MC_PATH_COUNT })
            : t('charts:visuals.mc.subtitle', { count: MC_PATH_COUNT })
        }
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
            {t('charts:shared.simulating', { count: MC_PATH_COUNT })}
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
                {t('charts:shared.recalculating')}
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
                  ariaLabel={t('charts:visuals.mc.aria')}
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
          title={t('charts:visuals.retireWealth.title', { age: appState.retireAge })}
          subtitle={t('charts:visuals.retireWealth.subtitle', { count: mc.run.N, basis })}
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
          title={t('charts:visuals.mcIncome.title')}
          subtitle={t('charts:visuals.mcIncome.subtitle', { count: mc.run.N, basis })}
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
          title={t('charts:visuals.survival.title')}
          subtitle={t('charts:visuals.survival.subtitle')}
        >
          {survivalChartOption && (
            <EChart
              option={survivalChartOption}
              height={260}
              ariaLabel={t('charts:visuals.survival.aria')}
            />
          )}
        </ChartCard>
      )}

      {mc !== null && (
        <ChartCard
          title={t('charts:visuals.ending.title', { age: appState.lifeExp })}
          subtitle={t('charts:visuals.ending.subtitle', { basis })}
        >
          {endingBalanceChartOption && (
            <EChart
              option={endingBalanceChartOption}
              height={300}
              ariaLabel={t('charts:visuals.ending.aria')}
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
          title={t('charts:visuals.enough.title')}
          subtitle={
            appState.realMode
              ? t('charts:visuals.enough.subtitleReal', { symbol, country: countryName })
              : appState.scaleSalaryWithInflation
                ? t('charts:visuals.enough.subtitleNominalScaled', { symbol, country: countryName })
                : t('charts:visuals.enough.subtitleNominalFlat', { symbol, country: countryName })
          }
        >
          <ThermometerMeter {...meters.replacement} />
          <ThermometerMeter {...meters.coverage} />
        </ChartCard>

        <ChartCard
          title={t('charts:visuals.living.title', { country: countryName })}
          subtitle={
            appState.realMode
              ? t('charts:visuals.living.subtitleReal', { symbol })
              : t('charts:visuals.living.subtitleNominal')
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
            <span>
              {t('charts:visuals.living.tight', { amount: fmt.moneyShort(lsModest, currency) })}
            </span>
            <span>
              {t('charts:visuals.livingBands.modest', {
                from: fmt.moneyShort(lsModest, currency),
                to: fmt.moneyShort(lsMiddle, currency),
              })}
            </span>
            <span>
              {t('charts:visuals.livingBands.middle', {
                from: fmt.moneyShort(lsMiddle, currency),
                to: fmt.moneyShort(lsComfort, currency),
              })}
            </span>
            <span>
              {t('charts:visuals.livingBands.comfortable', {
                amount: fmt.moneyShort(lsComfort, currency),
              })}
            </span>
          </div>
        </ChartCard>
      </div>

      <ChartCard
        title={t('charts:visuals.waterfall.title')}
        subtitle={t('charts:visuals.waterfall.subtitle')}
      >
        <IncomeWaterfall appState={appState} summary={summary} />
      </ChartCard>

      <ChartCard
        title={t('charts:visuals.drawSource.title')}
        subtitle={
          appState.withdrawalStrategy === 'proRata'
            ? t('charts:visuals.drawSource.subtitleProRata', { basis })
            : t('charts:visuals.drawSource.subtitleSequenced', { basis })
        }
      >
        <EChart
          option={drawSourceChartOption}
          height={300}
          ariaLabel={t('charts:visuals.drawSource.aria')}
        />
      </ChartCard>

      <ChartCard
        title={t('charts:visuals.sankey.title')}
        subtitle={t('charts:visuals.sankey.subtitle', { symbol })}
      >
        <MoneyFlowSankey state={appState} summary={summary} />
      </ChartCard>

      <ChartCard
        title={t('charts:visuals.tornado.title')}
        subtitle={t('charts:visuals.tornado.subtitle')}
      >
        <SensitivityTornado
          appState={appState}
          baseSum={summary}
          tornadoMode={tornadoMode}
          setTornadoMode={setTornadoMode}
          inflationVol={mc?.inflationVol ?? null}
        />
      </ChartCard>

      <div className="note-callout">{t('charts:visuals.tornadoNote')}</div>
    </CalculatorLayout>
  )
}
