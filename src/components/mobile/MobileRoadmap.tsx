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
  const currency = getCountry(appState.countryId).currency

  const accumYears = summary.yearsToRetire
  const drawYears = summary.yearsInRetirement
  const portfolioStr = fmt.moneyShort(picked.portfolio, currency)

  const accumPts = picked.series.filter(
    (pt) => pt.phase === 'accumulation' && pt.annualInvested != null,
  )
  const firstInvest = accumPts[0]?.annualInvested ?? 0
  const lastInvest = accumPts.length ? accumPts[accumPts.length - 1].annualInvested! : 0
  let investCaption = accumPts.length === 0 ? '—' : `~${fmt.moneyShort(firstInvest, currency)}/yr`
  if (
    accumPts.length > 0 &&
    appState.scaleContributionsWithInflation &&
    Math.abs(lastInvest - firstInvest) > 100
  ) {
    investCaption = `${fmt.moneyShort(firstInvest, currency)} → ${fmt.moneyShort(lastInvest, currency)}/yr`
  }
  const annualDraw = calc.plannedGrossDrawMonthly(appState, summary) * 12

  return (
    <div
      className="m-roadmap"
      role="img"
      aria-label={`Life roadmap: age ${appState.currentAge} today, accumulating for ${accumYears} years to retirement at ${appState.retireAge} with ${portfolioStr} saved, then ${drawYears} years of drawdown to age ${appState.lifeExp}.`}
    >
      {/* today */}
      <div className="m-roadmap-row" data-phase="accum">
        <div className="m-roadmap-rail" data-rail="down">
          <span className="m-roadmap-node" data-kind="today" />
        </div>
        <div className="m-roadmap-stop">
          <span className="m-roadmap-stop-label">Today</span>
          <span className="m-roadmap-stop-sub">age {appState.currentAge}</span>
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
          <span className="m-roadmap-leg-phase">↗ Accumulating · {accumYears} yrs</span>
          <span className="m-roadmap-leg-note font-hand">putting in {investCaption}</span>
        </div>
      </div>

      {/* retirement — the pivot */}
      <div className="m-roadmap-row" data-phase="pivot">
        <div className="m-roadmap-rail" data-rail="split">
          <span className="m-roadmap-node" data-kind="retire" />
        </div>
        <div className="m-roadmap-stop">
          <span className="m-roadmap-stop-label" data-kind="retire">
            Retirement · age {appState.retireAge}
          </span>
          <span className="m-roadmap-stop-saved">{portfolioStr} saved</span>
        </div>
      </div>

      {/* drawdown leg */}
      <div className="m-roadmap-row" data-phase="draw" style={{ minHeight: legHeight(drawYears) }}>
        <div className="m-roadmap-rail" data-rail="full" />
        <div className="m-roadmap-leg">
          <span className="m-roadmap-leg-phase">↘ Drawing down · {drawYears} yrs</span>
          <span className="m-roadmap-leg-note font-hand">
            taking out ~{fmt.moneyShort(annualDraw, currency)}/yr
          </span>
        </div>
      </div>

      {/* life expectancy */}
      <div className="m-roadmap-row" data-phase="draw">
        <div className="m-roadmap-rail" data-rail="up">
          <span className="m-roadmap-node" data-kind="end" />
        </div>
        <div className="m-roadmap-stop">
          <span className="m-roadmap-stop-label">Life expectancy</span>
          <span className="m-roadmap-stop-sub">age {appState.lifeExp}</span>
        </div>
      </div>
    </div>
  )
}
