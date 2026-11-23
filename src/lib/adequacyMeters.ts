import type { AppState, Summary } from './types'
import type { CountryProfile } from './countries/types'
import { calc } from './calc'
import { needsVsIncome } from './needsVsIncome'
import { cumulativeInflationFactor } from './inflation'
import { coveragePillClass, replacementPillClass, replacementVerdictLabel } from './chartVerdicts'
import { fmt } from './format'
import { msg, type MsgDescriptor } from './msg'

/** One colour band of a {@link ThermometerMeter} track (matches its `MeterSegment`). */
export interface MeterBand {
  end: number
  color: string
}

/** Props for a single `ThermometerMeter`, ready to spread into the component. */
export interface MeterProps {
  label: MsgDescriptor
  marker: number
  segments: MeterBand[]
  pill?: { text: MsgDescriptor; className: string } | undefined
  note: MsgDescriptor
  ariaLabel: MsgDescriptor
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
 * pills and verdicts — they can't drift. Pure / React-free; segment colours are CSS token
 * references (the meter track is a DOM gradient), so the "too low" band is `--risk`.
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

  const replLabel = msg(
    state.realMode
      ? 'charts:meters.replacement.labelToday'
      : state.scaleSalaryWithInflation
        ? 'charts:meters.replacement.labelAtRetirement'
        : 'charts:meters.replacement.labelFlatNominal',
  )
  const replPct = Math.round(ratio * 100)

  const replacement: MeterProps = {
    label: replLabel,
    marker: Math.min(1, ratio),
    segments: [
      { end: 0.4, color: 'var(--risk)' },
      { end: 0.65, color: 'var(--amber)' },
      { end: 0.85, color: 'var(--sage)' },
      { end: 1, color: 'var(--blue)' },
    ],
    pill: {
      text: msg('charts:meters.replacement.pill', { pct: replPct }),
      className: replacementPillClass(ratio),
    },
    note: msg('charts:meters.replacement.note', {
      verdict: replacementVerdictLabel(ratio),
      income: fmt.moneyShort(retIncome, currency),
      net: fmt.moneyShort(baselineNet, currency),
    }),
    ariaLabel: msg('charts:meters.replacement.aria', { pct: replPct }),
  }

  const money = state.realMode
    ? msg('charts:meters.coverage.moneyToday')
    : msg('charts:meters.coverage.moneyFuture', { symbol: currency.symbol })
  const need = msg(
    needsCover.basis === 'lean'
      ? 'charts:meters.coverage.needLean'
      : 'charts:meters.coverage.needLifestyle',
  )
  const covPct = Math.round(needsCover.coverageRatio * 100)
  const coverageNote =
    needsCover.need <= 0
      ? msg('charts:meters.coverage.noTarget')
      : needsCover.coversNeed
        ? msg('charts:meters.coverage.covers', {
            need,
            surplus: fmt.moneyShort(needsCover.surplus, currency),
            money,
          })
        : msg('charts:meters.coverage.short', {
            need,
            shortfall: fmt.moneyShort(-needsCover.surplus, currency),
            money,
          })

  const coverage: MeterProps = {
    label: msg('charts:meters.coverage.label'),
    marker: Math.min(1, needsCover.coverageRatio / 2),
    segments: [
      { end: 0.5, color: 'var(--risk)' },
      { end: 0.6, color: 'var(--sage)' },
      { end: 1, color: 'var(--blue)' },
    ],
    pill:
      needsCover.need > 0
        ? {
            text: msg('charts:meters.coverage.pill', { pct: covPct }),
            className: coveragePillClass(needsCover.coverageRatio),
          }
        : undefined,
    note: coverageNote,
    ariaLabel: msg('charts:meters.coverage.aria', { pct: covPct }),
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
      ? { id: 'tight', cls: 'pill-bad' }
      : retIncome < lsMiddle
        ? { id: 'modest', cls: 'pill-warn' }
        : retIncome < lsComfort
          ? { id: 'middle', cls: 'pill-good' }
          : { id: 'comfortable', cls: 'pill-info' }
  const incomeShort = fmt.moneyShort(retIncome, currency)

  const living: MeterProps = {
    label: msg('charts:meters.living.label'),
    marker: Math.min(1, retIncome / lsMax),
    segments: [
      { end: lsModest / lsMax, color: 'var(--risk)' },
      { end: lsMiddle / lsMax, color: 'var(--amber)' },
      { end: lsComfort / lsMax, color: 'var(--sage)' },
      { end: 1, color: 'var(--blue)' },
    ],
    pill: { text: msg(`charts:meters.living.band.${lsBand.id}`), className: lsBand.cls },
    note: msg('charts:meters.living.note', {
      income: incomeShort,
      band: msg(`charts:meters.living.bandInline.${lsBand.id}`),
    }),
    ariaLabel: msg('charts:meters.living.aria', {
      income: incomeShort,
      band: msg(`charts:meters.living.band.${lsBand.id}`),
    }),
  }

  return {
    replacement,
    coverage,
    living,
    livingBands: { modest: lsModest, middle: lsMiddle, comfort: lsComfort },
  }
}
