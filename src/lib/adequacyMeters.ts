import type { AppState, Summary } from './types'
import type { CountryProfile } from './countries/types'
import { calc } from './calc'
import { needsVsIncome } from './needsVsIncome'
import { cumulativeInflationFactor } from './inflation'
import { coveragePillClass, replacementPillClass, replacementVerdictLabel } from './chartVerdicts'
import { fmt } from './format'

/** One colour band of a {@link ThermometerMeter} track (matches its `MeterSegment`). */
export interface MeterBand {
  end: number
  color: string
}

/** Props for a single `ThermometerMeter`, ready to spread into the component. */
export interface MeterProps {
  label: string
  marker: number
  segments: MeterBand[]
  pill?: { text: string; className: string } | undefined
  note: string
  ariaLabel: string
}

/** Country living-standard band edges (active money mode) for the legend footer. */
export interface LivingBands {
  modest: number
  middle: number
  comfort: number
}

export interface AdequacyMeters {
  /** Replacement rate: projected income vs net salary. */
  replacement: MeterProps
  /** Coverage of the user's own spending target. */
  coverage: MeterProps
  /** Projected income against generic country living-standard bands. */
  living: MeterProps
  /** Band edges behind {@link AdequacyMeters.living}, for the legend under the meter. */
  livingBands: LivingBands
}

/**
 * Single source of truth for the three "Will it be enough?" bar meters (replacement
 * rate, spending-target coverage, living-standard band). Extracted from `VisualsView`
 * so the desktop Visuals tab and the mobile canvas render identical markers, segments,
 * pills and verdicts — they can't drift. Pure / React-free; segment colours mirror the
 * old radial gauges so the bar restyle keeps the same palette.
 */
export function adequacyMeters(
  state: AppState,
  summary: Summary,
  country: CountryProfile,
): AdequacyMeters {
  const currency = country.currency

  const baselineNet = calc.baselineNetForReplacement(state, summary)
  const retIncome = calc.retirementIncomeForRatio(state, summary)
  const ratio = calc.replacementRatio(state, summary)
  const needsCover = needsVsIncome(state, summary)

  const replLabel = state.realMode
    ? 'vs net salary today'
    : state.scaleSalaryWithInflation
      ? 'vs net salary at retirement'
      : 'vs net salary (flat nominal)'

  const replacement: MeterProps = {
    label: replLabel,
    marker: Math.min(1, ratio),
    segments: [
      { end: 0.4, color: '#c14e26' },
      { end: 0.65, color: '#d9a441' },
      { end: 0.85, color: '#6b8e4e' },
      { end: 1, color: '#4a6b8a' },
    ],
    pill: { text: `${Math.round(ratio * 100)}%`, className: replacementPillClass(ratio) },
    note: `${replacementVerdictLabel(ratio)} — ${fmt.moneyShort(
      retIncome,
      currency,
    )}/mo vs ${fmt.moneyShort(baselineNet, currency)} net.`,
    ariaLabel: `Replacement rate ${Math.round(ratio * 100)} percent of net salary`,
  }

  const moneyLabel = state.realMode ? "today's money" : `future ${currency.symbol}`
  const needWord = needsCover.basis === 'lean' ? 'necessary spending' : "today's lifestyle"
  const covPct = Math.round(needsCover.coverageRatio * 100)
  const coverageNote =
    needsCover.need <= 0
      ? 'Set a spending target in the inputs to see whether your plan covers it.'
      : needsCover.coversNeed
        ? `Covers your ${needWord} with ${fmt.moneyShort(needsCover.surplus, currency)}/mo to spare (${moneyLabel}).`
        : `Falls ${fmt.moneyShort(-needsCover.surplus, currency)}/mo short of your ${needWord} (${moneyLabel}).`

  const coverage: MeterProps = {
    label: 'vs your spending target',
    marker: Math.min(1, needsCover.coverageRatio / 2),
    segments: [
      { end: 0.5, color: '#c14e26' },
      { end: 0.6, color: '#6b8e4e' },
      { end: 1, color: '#4a6b8a' },
    ],
    pill:
      needsCover.need > 0
        ? { text: `${covPct}% covered`, className: coveragePillClass(needsCover.coverageRatio) }
        : undefined,
    note: coverageNote,
    ariaLabel: `Spending coverage ${covPct} percent of your target`,
  }

  const bandsInfl = state.realMode
    ? 1
    : cumulativeInflationFactor(state, country, summary.yearsToRetire)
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

  const living: MeterProps = {
    label: 'your projected income',
    marker: Math.min(1, retIncome / lsMax),
    segments: [
      { end: lsModest / lsMax, color: '#c14e26' },
      { end: lsMiddle / lsMax, color: '#d9a441' },
      { end: lsComfort / lsMax, color: '#6b8e4e' },
      { end: 1, color: '#4a6b8a' },
    ],
    pill: { text: lsBand.name, className: lsBand.cls },
    note: `${fmt.moneyShort(retIncome, currency)}/mo lands in the ${lsBand.name.toLowerCase()} band.`,
    ariaLabel: `Projected income ${fmt.moneyShort(retIncome, currency)} is in the ${lsBand.name} band`,
  }

  return {
    replacement,
    coverage,
    living,
    livingBands: { modest: lsModest, middle: lsMiddle, comfort: lsComfort },
  }
}
