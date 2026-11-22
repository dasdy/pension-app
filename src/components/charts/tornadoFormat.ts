import type { ChartT } from './chartOptions/_shared'
import type { CurrencyDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'
import type { TornadoMode } from '../../lib/types'

/** Signed tornado delta: full money for the monthly-pension metric, compact for the portfolio. */
export function fmtTornadoDelta(v: number, mode: TornadoMode, currency: CurrencyDef): string {
  const sign = v >= 0 ? '+' : '−'
  const abs = Math.abs(v)
  return sign + (mode === 'pension' ? fmt.money(abs, currency) : fmt.moneyShort(abs, currency))
}

/** Signed replacement-ratio delta in percentage points (0.05 → "+5.0 pp"). */
export function fmtTornadoPp(t: ChartT, v: number, locale: string): string {
  const sign = v >= 0 ? '+' : '−'
  return t('charts:tornado.pp', { value: `${sign}${fmt.decimal(Math.abs(v) * 100, 1, locale)}` })
}

/** Bar fill for a delta: good news sage, bad news terracotta. */
export const tornadoBarColor = (v: number) => (v >= 0 ? 'var(--sage)' : 'var(--terracotta)')

/** Text colour for a signed delta: the AA-safe ink variants of the bar hues. */
export const tornadoTextColor = (v: number) =>
  v >= 0 ? 'var(--sage-ink)' : 'var(--terracotta-ink)'
