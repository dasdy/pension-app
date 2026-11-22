import { calc } from './calc'
import { msg, type MsgDescriptor } from './msg'
import type { AppState, Summary } from './types'

/**
 * The monthly-income waterfall shared by the desktop `IncomeWaterfall` and the
 * `MobileWaterfall`: gross draw, minus withdrawal tax, net draw, plus state pension,
 * total. Values follow `state.realMode`.
 */

export type WaterfallRowId = 'gross' | 'tax' | 'net' | 'statePension' | 'total'

export interface WaterfallRow {
  id: WaterfallRowId
  label: MsgDescriptor
  /** Non-negative amount per month. */
  value: number
  /** How the row combines with the one above: shown as a leading −/+ sign. */
  op: 'none' | 'subtract' | 'add'
  color: string
  /** The bottom-line row, drawn heavier. */
  emphasis: boolean
  /** Bar width as a share (0..1) of the widest row. */
  barFraction: number
}

export interface WaterfallModel {
  rows: WaterfallRow[]
  /** Lifetime product fees (same basis as the rows); 0 hides the fees line. */
  lifetimeFees: number
  /** Share (0..1) of the total monthly income that the state pension provides. */
  stateShare: number
}

export function waterfallModel(state: AppState, summary: Summary): WaterfallModel {
  const real = state.realMode
  const gross = calc.plannedGrossDrawMonthly(state, summary)
  const net = real ? summary.afterTaxReal : summary.afterTaxNom
  const tax = Math.max(0, gross - net)
  const statePension = real ? summary.stateReal : summary.stateNom
  const total = net + statePension
  const max = Math.max(gross, total, 1)

  const row = (
    id: WaterfallRowId,
    value: number,
    color: string,
    op: WaterfallRow['op'] = 'none',
    emphasis = false,
  ): WaterfallRow => ({
    id,
    label: msg(`charts:waterfall.${id}`),
    value: Math.abs(value),
    op,
    color,
    emphasis,
    barFraction: Math.abs(value) / max,
  })

  return {
    rows: [
      row('gross', gross, 'var(--terracotta)'),
      row('tax', tax, 'var(--warn)', 'subtract'),
      row('net', net, 'var(--terracotta)'),
      row('statePension', statePension, 'var(--blue)', 'add'),
      row('total', total, 'var(--sage)', 'none', true),
    ],
    lifetimeFees: real ? summary.lifetimeFeesReal : summary.lifetimeFeesNom,
    stateShare: statePension / Math.max(total, 1),
  }
}

/** Leading sign for a waterfall row's amount. */
export const waterfallSign = (op: WaterfallRow['op']) =>
  op === 'subtract' ? '−' : op === 'add' ? '+' : ''
