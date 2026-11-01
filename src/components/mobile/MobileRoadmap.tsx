import { useTranslation } from 'react-i18next'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, PickedSummary, Summary } from '../../lib/types'

/**
 * Mobile replacement for the desktop `LifeRoadmap`. The desktop chart is a 1080-wide
 * horizontal SVG; scaled to a phone it renders at ~3× shrink, so its text is unreadable
 * and the three milestone labels collide. Here the journey runs *vertically* — a transit
 * route read top-to-bottom — using real HTML text (always crisp) instead of a scaled
 * viewBox. Each phase's rail segment height is proportional to its duration, so the
 * "longer road = more years" read of the desktop width survives the rotation.
 */

/** Rail segment height in px, scaled by phase length but bounded so short phases stay legible. */
function legHeight(years: number): number {
  return Math.max(76, Math.min(170, Math.round(40 + years * 3)))
}

export function MobileRoadmap({
  appState,
  summary,
  picked,
}: {
  appState: AppState
  summary: Summary
  picked: PickedSummary
}) {
  const { t } = useTranslation(['common', 'charts'])
  const currency = getCountry(appState.countryId).currency

  const accumYears = summary.yearsToRetire
  const drawYears = summary.yearsInRetirement
  const portfolioStr = fmt.moneyShort(picked.portfolio, currency)

  const accumPts = picked.series.filter(
    (pt) => pt.phase === 'accumulation' && pt.annualInvested != null,
  )
  const firstInvest = accumPts[0]?.annualInvested ?? 0
  const lastInvest = accumPts.length ? accumPts[accumPts.length - 1].annualInvested! : 0
  let investCaption =
    accumPts.length === 0
      ? '—'
      : t('charts:roadmap.investFlat', { amount: fmt.moneyShort(firstInvest, currency) })
  if (
    accumPts.length > 0 &&
    appState.scaleContributionsWithInflation &&
    Math.abs(lastInvest - firstInvest) > 100
  ) {
    investCaption = t('charts:roadmap.mobile.investPath', {
      first: fmt.moneyShort(firstInvest, currency),
      last: fmt.moneyShort(lastInvest, currency),
    })
  }
  const annualDraw = calc.plannedGrossDrawMonthly(appState, summary) * 12

  return (
    <figure
      className="m-roadmap"
      aria-label={t('charts:roadmap.mobile.aria', {
        current: appState.currentAge,
        accumYears,
        retire: appState.retireAge,
        portfolio: portfolioStr,
        drawYears,
        lifeExp: appState.lifeExp,
      })}
    >
      {/* today */}
      <div className="m-roadmap-row" data-phase="accum">
        <div className="m-roadmap-rail" data-rail="down">
          <span className="m-roadmap-node" data-kind="today" />
        </div>
        <div className="m-roadmap-stop">
          <span className="m-roadmap-stop-label">{t('charts:roadmap.mobile.today')}</span>
          <span className="m-roadmap-stop-sub">
            {t('charts:roadmap.age', { age: appState.currentAge })}
          </span>
        </div>
      </div>

      {/* accumulation leg */}
      <div
        className="m-roadmap-row"
        data-phase="accum"
        style={{ minHeight: legHeight(accumYears) }}
      >
        <div className="m-roadmap-rail" data-rail="full" />
        <div className="m-roadmap-leg">
          <span className="m-roadmap-leg-phase">
            {t('charts:roadmap.mobile.accumulating', { count: accumYears })}
          </span>
          <span className="m-roadmap-leg-note font-hand">
            {t('charts:roadmap.puttingIn', { amount: investCaption })}
          </span>
        </div>
      </div>

      {/* retirement — the pivot */}
      <div className="m-roadmap-row" data-phase="pivot">
        <div className="m-roadmap-rail" data-rail="split">
          <span className="m-roadmap-node" data-kind="retire" />
        </div>
        <div className="m-roadmap-stop">
          <span className="m-roadmap-stop-label" data-kind="retire">
            {t('charts:roadmap.mobile.retirement', { age: appState.retireAge })}
          </span>
          <span className="m-roadmap-stop-saved">
            {t('charts:roadmap.saved', { amount: portfolioStr })}
          </span>
        </div>
      </div>

      {/* drawdown leg */}
      <div className="m-roadmap-row" data-phase="draw" style={{ minHeight: legHeight(drawYears) }}>
        <div className="m-roadmap-rail" data-rail="full" />
        <div className="m-roadmap-leg">
          <span className="m-roadmap-leg-phase">
            {t('charts:roadmap.mobile.drawingDown', { count: drawYears })}
          </span>
          <span className="m-roadmap-leg-note font-hand">
            {t('charts:roadmap.takingOut', { amount: fmt.moneyShort(annualDraw, currency) })}
          </span>
        </div>
      </div>

      {/* life expectancy */}
      <div className="m-roadmap-row" data-phase="draw">
        <div className="m-roadmap-rail" data-rail="up">
          <span className="m-roadmap-node" data-kind="end" />
        </div>
        <div className="m-roadmap-stop">
          <span className="m-roadmap-stop-label">{t('charts:roadmap.mobile.lifeExp')}</span>
          <span className="m-roadmap-stop-sub">
            {t('charts:roadmap.age', { age: appState.lifeExp })}
          </span>
        </div>
      </div>
    </figure>
  )
}
