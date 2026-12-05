import type { CurrencyDef } from './countries/types'

/**
 * Number formatting. Digits follow the **country** locale (`country.currency.locale`), never the UI
 * language — callers pass the locale (or the `CurrencyDef`) in; this module never looks up the active
 * country itself. Components must not call `.toFixed()` on visible numbers (Oxlint-enforced): use
 * `decimal` for a `{{value}}` param whose catalog string carries its own unit, `pct` for a
 * self-contained percentage.
 */

const nfCache = new Map<string, Intl.NumberFormat>()

function nf(locale: string, opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(opts)}`
  let f = nfCache.get(key)
  if (!f) {
    f = new Intl.NumberFormat(locale, opts)
    nfCache.set(key, f)
  }
  return f
}

function formatGrouped(n: number, locale: string): string {
  return nf(locale, { maximumFractionDigits: 0 }).format(Math.round(n))
}

/**
 * Compact mantissa + `k` / `M`. The mantissa uses the locale's decimal separator, but the suffix
 * stays `k`/`M` on purpose: Intl's `notation: 'compact'` would print words in the *country*
 * language (`tis.`, `mil.`) inside whatever UI language is active.
 */
function compact(n: number, locale: string): string {
  const abs = Math.abs(n)
  if (abs >= 1e6) {
    return nf(locale, { maximumFractionDigits: abs >= 1e7 ? 1 : 2 }).format(n / 1e6) + 'M'
  }
  if (abs >= 1e3) return nf(locale, { maximumFractionDigits: 0 }).format(n / 1000) + NBSP + 'k'
  return formatGrouped(n, locale)
}

/**
 * The gap before `k` and a suffix symbol is a no-break space, like Intl's own group separator, so a
 * figure never wraps away from its unit ("26 236 / Kč"). In mono text these gaps render at Inter's
 * width (the `Mono Gap` face in global.css), not a full mono cell.
 */
const NBSP = '\u00a0'

function withCurrency(amount: string, currency: CurrencyDef): string {
  return currency.symbolPosition === 'prefix'
    ? `${currency.symbol}${amount}`
    : `${amount}${NBSP}${currency.symbol}`
}

export const fmt = {
  /** Number with locale grouping but no currency symbol — useful for chart axes. */
  number(n: number, locale = 'en-US'): string {
    if (!Number.isFinite(n)) return '—'
    return formatGrouped(n, locale)
  },

  /** Compact number (k / M), no currency symbol — useful for chart axis ticks. */
  numberShort(n: number, locale = 'en-US'): string {
    if (!Number.isFinite(n)) return '—'
    return compact(n, locale)
  },

  money(n: number, currency: CurrencyDef, opts: { compact?: boolean } = {}): string {
    if (!Number.isFinite(n)) return '—'
    if (opts.compact) return withCurrency(compact(n, currency.locale), currency)
    return withCurrency(formatGrouped(n, currency.locale), currency)
  },

  moneyShort(n: number, currency: CurrencyDef): string {
    return this.money(n, currency, { compact: true })
  },

  /** Fixed-digit decimal in the locale (`6.8, 2, 'cs-CZ'` → `"6,80"`). No unit. */
  decimal(n: number, dp: number, locale = 'en-US'): string {
    if (!Number.isFinite(n)) return '—'
    return nf(locale, { minimumFractionDigits: dp, maximumFractionDigits: dp }).format(n)
  },

  /**
   * A 0–1 fraction as a percentage with locale digits (`0.068, 1, 'cs-CZ'` → `"6,8%"`). The `%`
   * is appended without a space on purpose, to match the `{{value}}%` catalog strings, so one panel
   * never mixes `6,8 %` and `6,8%`.
   */
  pct(n: number, dp = 1, locale = 'en-US'): string {
    if (!Number.isFinite(n)) return '—'
    return `${this.decimal(n * 100, dp, locale)}%`
  },

  age(n: number): string {
    return Math.round(n).toString()
  },
}
