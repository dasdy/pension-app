import { calc } from './calc'
import type { CountryProfile } from './countries/types'
import { msg, type MsgDescriptor } from './msg'
import type { AppState } from './types'

export type BreakdownSegmentKind = 'product' | 'necessary' | 'discretionary'

export interface BreakdownSegment {
  id: string
  label: MsgDescriptor
  amount: number
  color: string
  kind: BreakdownSegmentKind
}

export interface SalaryBreakdown {
  net: number
  segments: BreakdownSegment[]
}

const NECESSARY_COLOR = 'var(--gray)'
const DISCRETIONARY_COLOR = 'var(--hair-2)'

/**
 * Build the net-salary breakdown for the sidebar bar visualisation. Segments
 * are listed in the country's product order, then necessary expenses, then
 * the discretionary remainder. State bonuses are intentionally excluded —
 * the bar shows how the user's own net is allocated, not what lands in pots.
 */
export function buildSalaryBreakdown(state: AppState, country: CountryProfile): SalaryBreakdown {
  const net = calc.netSalary(state, state.salary)
  const totalProducts = calc.totalMonthlyContrib(state)
  const necessary = Math.max(0, Math.min(state.necessaryExpenses, Math.max(0, net - totalProducts)))
  const discretionary = Math.max(0, net - totalProducts - necessary)

  const segments: BreakdownSegment[] = []
  for (const product of country.products) {
    const monthly = state.products[product.key]?.monthly ?? 0
    if (monthly <= 0) continue
    segments.push({
      id: product.key,
      label: msg(product.shortNameKey),
      amount: monthly,
      color: product.accent,
      kind: 'product',
    })
  }
  if (necessary > 0) {
    segments.push({
      id: 'necessary',
      label: msg('inputs:salaryBreakdown.necessary'),
      amount: necessary,
      color: NECESSARY_COLOR,
      kind: 'necessary',
    })
  }
  if (discretionary > 0) {
    segments.push({
      id: 'discretionary',
      label: msg('inputs:salaryBreakdown.discretionary'),
      amount: discretionary,
      color: DISCRETIONARY_COLOR,
      kind: 'discretionary',
    })
  }
  return { net, segments }
}
