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

/**
 * Sign of a delta, for a bar's `data-sign`. The CSS paints it: `pos` is a plain sage fill,
 * `neg` a hatched terracotta fill, so the direction doesn't rest on red/green alone.
 */
export const tornadoSign = (v: number): 'pos' | 'neg' => (v >= 0 ? 'pos' : 'neg')

/**
 * Width, in `ch` of the mono value font, to reserve beside each half for the value labels
 * that sit past the bar ends: the longest formatted value, plus one for glyphs (₴, ₹) that
 * fall back to a wider font.
 */
export function tornadoGutterCh(values: number[], format: (v: number) => string): number {
  return Math.max(0, ...values.map((v) => format(v).length)) + 1
}

/** Text colour for a signed delta: the AA-safe ink variants of the bar hues. */
export const tornadoTextColor = (v: number) =>
  v >= 0 ? 'var(--sage-ink)' : 'var(--terracotta-ink)'
