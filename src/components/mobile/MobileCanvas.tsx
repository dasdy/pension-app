import { useMemo, useId, type RefObject } from 'react'
import { prefersReducedMotion } from '../../hooks/usePrefersReducedMotion'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { MC_PATH_COUNT } from '../../lib/mcConfig'
import { mcIncomePercentiles } from '../../lib/mcIncome'
import { findBestProductKey } from '../../lib/findBestProduct'
import { adequacyMeters } from '../../lib/adequacyMeters'
import { benefitGauges } from '../../lib/benefitGauges'
import { modeDelta } from '../../lib/modeDelta'
import { accentHeader } from '../../lib/contrast'
import { fmt } from '../../lib/format'
import { useShallow } from 'zustand/react/shallow'
import { selectCountrySlice, useAppStore } from '../../store/useAppStore'
import { useMonteCarlo } from '../../hooks/useMonteCarlo'
import { EChart } from '../charts/EChart'
import { ResultsAnnouncer } from '../ResultsAnnouncer'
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
import { NumInput } from '../inputs/NumInput'
import { CrisisPanel } from '../charts/CrisisPanel'
import { CrisisCostReadout } from '../charts/CrisisCostReadout'
import { RetirementWealthReadout } from '../charts/RetirementWealthReadout'
import { EndingWealthReadout } from '../charts/EndingWealthReadout'
import { McIncomeReadout } from '../charts/McIncomeReadout'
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
import { sectionDomId, type MobileSectionId } from './mobileSections'
import { useTranslation } from 'react-i18next'
import { countryName, productShortName } from '../../i18n/countryText'
import { GlossaryHtml } from '../GlossaryHtml'
import { ChartCard } from '../layout/ChartCard'

/**
 * Section divider. `sectionId` is the key into MOBILE_SECTIONS and doubles as
 * the scroll anchor that MobileSectionNav jumps to / scrollspies on.
 */
function MobileSection({ sectionId }: { sectionId: MobileSectionId }) {
  const { t } = useTranslation()
  const headingId = useId()
  return (
    <section id={sectionDomId(sectionId)} className="m-section" aria-labelledby={headingId}>
      <h2 id={headingId} className="m-section-label">
        {t(`mobile.sections.${sectionId}.full`)}
      </h2>
    </section>
  )
}

function McLoading() {
  const { t } = useTranslation(['common', 'charts'])
  return (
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
      {t('charts:shared.simulating', { count: MC_PATH_COUNT })}
    </div>
  )
}

export function MobileCanvas({ scrollRef }: { scrollRef?: RefObject<HTMLDivElement | null> }) {
  const { t } = useTranslation(['common', 'charts', 'dashboard'])
  // Shallow per-country slice (same pattern as DashboardView): re-render only when an input changes,
  // not on every store write (activeTab, uiLanguage, …).
  const slice = useAppStore(useShallow(selectCountrySlice))
  const setProduct = useAppStore((s) => s.setProduct)
  const tornadoMode = useAppStore((s) => s.tornadoMode)
  const setTornadoMode = useAppStore((s) => s.setTornadoMode)
  const appState = useMemo(() => structuredClone(slice), [slice])
  const summary = useMemo(() => calc.summary(appState), [appState])
  const picked = useMemo(() => calc.pick(appState, summary), [appState, summary])
  const country = getCountry(appState.countryId)
  const currency = country.currency
  const meters = useMemo(
    () => adequacyMeters(appState, summary, country),
    [appState, summary, country],
  )
  const capGauges = useMemo(() => benefitGauges(appState), [appState])
  const fi = useMemo(() => calc.yearsUntilFI(appState, summary), [appState, summary])
  const coast = useMemo(() => calc.coastFI(appState, summary), [appState, summary])
  const bestKey = useMemo(() => findBestProductKey(appState, summary), [appState, summary])
  const { data: mc, isStale: mcStale } = useMonteCarlo(appState)
  const retireBand = mc ? mc.run.bands[mc.run.yearsToRetire] : undefined
  const mcIncome = useMemo(
    () => (retireBand ? mcIncomePercentiles(retireBand, picked) : undefined),
    [retireBand, picked],
  )
  const bands = meters.livingBands

  // Chart options are memoised so `memo(EChart)` can skip unchanged charts; `t` is in every dep
  // list so a language switch rebuilds them.
  const portfolioOpt = useMemo(
    () => stackedPortfolioOption(appState, picked, t),
    [appState, picked, t],
  )
  const wedgeOpt = useMemo(() => compoundWedgeOption(appState, picked, t), [appState, picked, t])
  const drawSourceOpt = useMemo(() => drawSourceOption(appState, picked, t), [appState, picked, t])
  const mcOpt = useMemo(
    () => (mc ? monteCarloOption(appState, mc.run.bands, summary, t) : null),
    [appState, mc, summary, t],
  )
  const survivalOpt = useMemo(
    () => (mc ? survivalCurveOption(appState, mc.run.depletionAges, mc.run.N, t) : null),
    [appState, mc, t],
  )
  const endingOpt = useMemo(
    () => (mc ? endingBalanceHistogramOption(appState, mc.run.endingBalances, t) : null),
    [appState, mc, t],
  )

  return (
    <div className="m-canvas" ref={scrollRef}>
      <div className="m-canvas-inner">
        <MobileHero picked={picked} currency={currency} realMode={appState.realMode} />
        <ResultsAnnouncer
          successRate={mc?.run.successRate ?? null}
          monthlyTotal={picked.total}
          depletionAge={picked.depletionAge}
          stale={mcStale}
          currency={currency}
        />

        {picked.depletionAge !== null && (
          <div className="note-callout is-warn m-depletion-callout">
            <GlossaryHtml html={t('charts:mobile.depletionHtml', { age: picked.depletionAge })} />
          </div>
        )}

        <MobileSection sectionId="enough" />

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.replacement.title')}
          subtitle={t('charts:mobile.replacement.subtitle')}
        >
          <ThermometerMeter {...meters.replacement} />
          <ThermometerMeter {...meters.coverage} />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.living.title', { country: countryName(t, country) })}
          subtitle={t('charts:mobile.living.subtitle')}
        >
          <ThermometerMeter {...meters.living} />
          <div
            className="gauge-footer"
            style={{
              marginTop: 14,
              fontSize: 12,
              color: 'var(--muted)',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '4px 10px',
            }}
          >
            <span>
              {t('charts:visuals.livingBands.tight', {
                amount: fmt.moneyShort(bands.modest, currency),
              })}
            </span>
            <span>
              {t('charts:visuals.livingBands.modest', {
                from: fmt.moneyShort(bands.modest, currency),
                to: fmt.moneyShort(bands.middle, currency),
              })}
            </span>
            <span>
              {t('charts:visuals.livingBands.middle', {
                from: fmt.moneyShort(bands.middle, currency),
                to: fmt.moneyShort(bands.comfort, currency),
              })}
            </span>
            <span>
              {t('charts:visuals.livingBands.comfortable', {
                amount: fmt.moneyShort(bands.comfort, currency),
              })}
            </span>
          </div>
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.fi.title')}
          subtitle={t('charts:mobile.fi.subtitle')}
        >
          <div className="m-fi-grid">
            <div className="m-fi-stat">
              <div className="m-fi-value">
                {fi.years === null ? '—' : t('charts:mobile.fi.years', { count: fi.years })}
              </div>
              <div className="m-fi-label">{t('charts:mobile.fi.untilFi')}</div>
            </div>
            <div className="m-fi-stat">
              <div className="m-fi-value">
                {fi.target <= 0 ? '—' : fmt.moneyShort(fi.target, currency)}
              </div>
              <div className="m-fi-label">
                {fi.target <= 0
                  ? appState.fiTargetMode === 'lean'
                    ? t('dashboard:kpi.fiSetNecessary')
                    : t('dashboard:kpi.fiSetSpending')
                  : appState.fiTargetMode === 'lean'
                    ? t('charts:mobile.fi.targetLean')
                    : t('charts:mobile.fi.targetLifestyle')}
              </div>
            </div>
          </div>
          {fi.target > 0 && (
            <p className="m-fi-coast">
              <strong>{t('dashboard:kpi.coast')}</strong>{' '}
              {coast.reached
                ? t('charts:mobile.fi.coastReached', { age: coast.age })
                : t('dashboard:kpi.coastNotYet')}
            </p>
          )}
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.cheque.title')}
          subtitle={t('charts:mobile.cheque.subtitle')}
        >
          <MobileWaterfall appState={appState} summary={summary} />
        </ChartCard>

        <MobileSection sectionId="where" />

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.contrib.title')}
          subtitle={t('charts:mobile.contrib.subtitle')}
        >
          <MobileContribDonut appState={appState} picked={picked} mode="contributions" />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('dashboard:byProduct.title')}
          subtitle={t('charts:mobile.byProductSubtitle')}
        >
          <MobileContribDonut appState={appState} picked={picked} mode="retirementFv" />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('dashboard:compare.title')}
          subtitle={t('charts:mobile.compareSubtitle')}
        >
          <div className="compare-grid">
            {country.products.map((p) => {
              const isBest = p.key === bestKey
              const fv = picked.fvByProduct[p.key] ?? 0
              const m = appState.products[p.key]?.monthly ?? 0
              const share = picked.portfolio > 0 ? (fv / picked.portfolio) * 100 : 0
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
                      htmlFor={`compare-${p.key}-monthly`}
                      style={{ fontSize: 12, color: 'var(--muted)' }}
                    >
                      {t('figures.monthly')}
                    </label>
                    <div className="compare-num">
                      <NumInput
                        id={`compare-${p.key}-monthly`}
                        value={m}
                        onChange={(v) => setProduct(p.key, 'monthly', v)}
                        step={100}
                        min={0}
                        inputMode="numeric"
                        suffix={currency.symbol}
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

        <ChartCard
          variant="mobile"
          title={t('charts:visuals.sankey.title')}
          subtitle={t('charts:mobile.sankeySubtitle')}
        >
          <MobileSankey appState={appState} summary={summary} />
        </ChartCard>

        <MobileSection sectionId="grows" />

        <ChartCard
          variant="mobile"
          title={t('charts:visuals.roadmap.title')}
          subtitle={t('charts:mobile.roadmapSubtitle')}
        >
          <MobileRoadmap appState={appState} summary={summary} picked={picked} />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:visuals.stacked.title')}
          subtitle={t('charts:mobile.stackedSubtitle')}
        >
          <EChart option={portfolioOpt} height={260} ariaLabel={t('charts:visuals.stacked.aria')} />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.wedge.title')}
          subtitle={t('charts:mobile.wedge.subtitle')}
        >
          <EChart option={wedgeOpt} height={280} ariaLabel={t('charts:visuals.wedge.aria')} />
          <CompoundGrowthReadout
            {...compoundGrowthSplit(appState, picked)}
            realMode={appState.realMode}
            retireAge={appState.retireAge}
            currency={currency}
          />
        </ChartCard>

        <MobileSection sectionId="markets" />

        <ChartCard
          variant="mobile"
          title={t('charts:visuals.mc.title')}
          subtitle={t('charts:mobile.mcSubtitle', { count: MC_PATH_COUNT })}
        >
          {mc === null || mcOpt === null ? (
            <McLoading />
          ) : (
            <div
              aria-busy={mcStale}
              style={{
                opacity: mcStale ? 0.55 : 1,
                transition: prefersReducedMotion() ? undefined : 'opacity 0.2s ease',
              }}
            >
              <EChart option={mcOpt} height={260} ariaLabel={t('charts:visuals.mc.aria')} />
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
          )}
        </ChartCard>

        {mc !== null && retireBand && (
          <ChartCard
            variant="mobile"
            title={t('charts:visuals.retireWealth.title', { age: appState.retireAge })}
            subtitle={t('charts:mobile.retireWealthSubtitle', { count: mc.run.N })}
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
            variant="mobile"
            title={t('charts:visuals.mcIncome.title')}
            subtitle={t('charts:mobile.mcIncomeSubtitle', { count: mc.run.N })}
          >
            <div className="m-scroll-x">
              <McIncomeReadout
                income={mcIncome}
                paths={mc.run.N}
                realMode={appState.realMode}
                currency={currency}
              />
            </div>
          </ChartCard>
        )}

        {mc !== null && survivalOpt && (
          <ChartCard
            variant="mobile"
            title={t('charts:mobile.survival.title')}
            subtitle={t('charts:mobile.survival.subtitle')}
          >
            <EChart
              option={survivalOpt}
              height={220}
              ariaLabel={t('charts:visuals.survival.aria')}
            />
          </ChartCard>
        )}

        {mc !== null && endingOpt && (
          <ChartCard
            variant="mobile"
            title={t('charts:visuals.ending.title', { age: appState.lifeExp })}
            subtitle={t('charts:mobile.endingSubtitle')}
          >
            <EChart option={endingOpt} height={240} ariaLabel={t('charts:visuals.ending.aria')} />
            <EndingWealthReadout
              endingBalances={mc.run.endingBalances}
              realMode={appState.realMode}
              lifeExp={appState.lifeExp}
              currency={currency}
            />
          </ChartCard>
        )}

        <MobileSection sectionId="income" />

        <ChartCard
          variant="mobile"
          title={t('charts:visuals.drawSource.title')}
          subtitle={t('charts:mobile.drawSourceSubtitle')}
        >
          <EChart
            option={drawSourceOpt}
            height={240}
            ariaLabel={t('charts:visuals.drawSource.aria')}
          />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:visuals.tornado.title')}
          subtitle={t('charts:mobile.tornadoSubtitle')}
        >
          <MobileTornado
            appState={appState}
            baseSum={summary}
            tornadoMode={tornadoMode}
            setTornadoMode={setTornadoMode}
            inflationVol={mc?.inflationVol ?? null}
          />
        </ChartCard>

        <MobileSection sectionId="benefits" />

        <GoalSeekCard />

        {capGauges.length > 0 && (
          <ChartCard
            variant="mobile"
            title={t('dashboard:benefitCaps.title')}
            subtitle={t('charts:mobile.benefitCapsSubtitle', { country: countryName(t, country) })}
          >
            <BenefitCapGauges
              rows={capGauges}
              countryName={countryName(t, country)}
              currency={currency}
            />
          </ChartCard>
        )}

        <ChartCard
          variant="mobile"
          title={t('dashboard:modeDelta.title')}
          subtitle={t('charts:mobile.modeDeltaSubtitle')}
        >
          <div className="m-scroll-x">
            <ModeDeltaReadout
              {...modeDelta(summary)}
              realMode={appState.realMode}
              currency={currency}
            />
          </div>
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.lifetime.title')}
          subtitle={t('charts:mobile.lifetime.subtitle')}
        >
          <LifetimeTotals appState={appState} summary={summary} />
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('dashboard:strategy.title')}
          subtitle={t('charts:mobile.strategySubtitle')}
        >
          <div className="m-scroll-x">
            <StrategyComparison appState={appState} />
          </div>
        </ChartCard>

        <ChartCard
          variant="mobile"
          title={t('charts:mobile.sizing.title')}
          subtitle={t('charts:mobile.sizing.subtitle')}
        >
          <div className="m-scroll-x">
            <WithdrawalModeComparison appState={appState} />
          </div>
        </ChartCard>

        <MobileSection sectionId="years" />

        <ChartCard
          variant="mobile"
          title={t('mobile.sections.years.full')}
          subtitle={t('charts:mobile.yearsSubtitle')}
        >
          <MobileYearList appState={appState} summary={summary} picked={picked} />
        </ChartCard>

        <div
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            padding: '8px 4px',
            lineHeight: 1.5,
          }}
        >
          {t('dashboard:disclaimer')}
        </div>
      </div>
    </div>
  )
}
