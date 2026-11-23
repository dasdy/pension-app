import { msg, type MsgDescriptor, type MsgParams } from './msg'

/**
 * Threshold logic for chart "verdict" pills and labels, extracted from the readout
 * components so the boundaries are testable and can't drift between a chart's pill
 * colour and its accompanying sentence. Pure and React-free (Vitest only picks up
 * `src/**` test files, so this is the only way these branches get covered).
 *
 * Each function returns a `pill-*` class name (see `global.css`) or a verdict
 * `MsgDescriptor` (resolved with `tMsg` in components).
 */

/** Plan-success share (0–1) → pill colour. */
export function successPillClass(rate: number): string {
  return rate >= 0.85
    ? 'pill-good'
    : rate >= 0.6
      ? 'pill-info'
      : rate >= 0.35
        ? 'pill-warn'
        : 'pill-bad'
}

interface PlanSuccessFacts {
  /** Success share as a whole percent (already rounded for display). */
  pct: number
  /** Monte Carlo paths behind the share (drives the plural form). */
  paths: number
  lifeExp: number
  /** Median depletion age of the paths that run out, or null if at least half survive. */
  medianDepletionAge: number | null
}

/**
 * Dashboard plan-success sentence. The copy is deliberately tone-neutral: it states what is
 * measured (portfolio survival) and never says "only" or "optimistic". The judgement lives
 * in the pill colour from {@link successPillClass} alone, so wording and colour can't drift
 * apart. `statePension` is the pre-formatted monthly state pension, or null when it is zero;
 * the "paid for life either way" clause is chosen from that data, not from translated text.
 */
export function planSuccessHeadlineMsg(
  p: PlanSuccessFacts & { statePension: string | null },
): MsgDescriptor {
  const { medianDepletionAge: depletion, statePension: amount } = p
  const params: MsgParams = { count: p.paths, age: p.lifeExp, pct: p.pct }
  if (depletion !== null) params['depletion'] = depletion
  if (amount !== null) params['amount'] = amount
  const key =
    depletion !== null
      ? amount !== null
        ? 'charts:planSuccess.verdictDepletionFloor'
        : 'charts:planSuccess.verdictDepletion'
      : amount !== null
        ? 'charts:planSuccess.verdictFloor'
        : 'charts:planSuccess.verdict'
  return msg(key, params)
}

/** Visuals / mobile Monte Carlo readout sentence. Tone-neutral, like {@link planSuccessHeadlineMsg}. */
export function planSuccessReadoutMsg(p: PlanSuccessFacts): MsgDescriptor {
  const params = { count: p.paths, age: p.lifeExp, pct: p.pct }
  return p.medianDepletionAge === null
    ? msg('charts:planSuccessReadout.verdict', params)
    : msg('charts:planSuccessReadout.verdictDepletion', {
        ...params,
        depletion: p.medianDepletionAge,
      })
}

/** Compound-growth share of the pot (percent, 0–100) → pill colour. */
export function growthPillClass(growthPct: number): string {
  return growthPct >= 50 ? 'pill-good' : growthPct >= 25 ? 'pill-info' : 'pill-warn'
}

/**
 * A crisis whose survival-rate hit is below half a percentage point is within Monte-Carlo
 * sampling resolution at the usual path count, so we frame it as "barely moves the plan".
 */
export function crisisNegligible(dropPp: number): boolean {
  return dropPp < 0.5
}

/** Crisis survival-rate drop (percentage points) → pill colour. */
export function crisisPillClass(dropPp: number): string {
  return crisisNegligible(dropPp) ? 'pill-info' : dropPp >= 10 ? 'pill-bad' : 'pill-warn'
}

/** Replacement ratio (retirement income ÷ net salary, 0–1+) → pill colour. */
export function replacementPillClass(ratio: number): string {
  return ratio < 0.4
    ? 'pill-bad'
    : ratio < 0.65
      ? 'pill-warn'
      : ratio < 0.85
        ? 'pill-good'
        : 'pill-info'
}

/** Replacement ratio → short verdict label (shares the boundaries of {@link replacementPillClass}). */
export function replacementVerdictLabel(ratio: number): MsgDescriptor {
  return msg(
    ratio < 0.4
      ? 'charts:verdict.replacement.tight'
      : ratio < 0.65
        ? 'charts:verdict.replacement.workable'
        : ratio < 0.85
          ? 'charts:verdict.replacement.coversMost'
          : 'charts:verdict.replacement.replaces',
  )
}

/**
 * Needs-vs-income coverage (projected income ÷ modelled need, 0–1+) → pill colour.
 * Below 1 the plan does not cover the user's own target spend (bad), 1–1.2 just
 * clears it (good), and a comfortable margin above that is the calm/info state.
 */
export function coveragePillClass(ratio: number): string {
  return ratio < 1 ? 'pill-bad' : ratio < 1.2 ? 'pill-good' : 'pill-info'
}
