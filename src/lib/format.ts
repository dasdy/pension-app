import type { CurrencyDef } from './countries/types'

function formatGrouped(n: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(n))
}

function withCurrency(amount: string, currency: CurrencyDef): string {
  return currency.symbolPosition === 'prefix'
    ? `${currency.symbol}${amount}`
    : `${amount} ${currency.symbol}`
}

export const fmt = {
  /** Number with locale grouping but no currency symbol — useful for chart axes. */
  number(n: number, locale = 'en-US'): string {
    if (!Number.isFinite(n)) return '—'
    return formatGrouped(n, locale)
  },

  /** Compact number (k / M), no currency symbol — useful for chart axis ticks. */
  numberShort(n: number): string {
    if (!Number.isFinite(n)) return '—'
    const abs = Math.abs(n)
    if (abs >= 1e6) return (n / 1e6).toFixed(abs >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' M'
    if (abs >= 1e3) return Math.round(n / 1000) + ' k'
    return Math.round(n).toString()
  },

  money(n: number, currency: CurrencyDef, opts: { compact?: boolean } = {}): string {
    if (!Number.isFinite(n)) return '—'
    const abs = Math.abs(n)
    if (opts.compact && abs >= 1e6) {
      const v = (n / 1e6).toFixed(abs >= 1e7 ? 1 : 2).replace(/\.?0+$/, '')
      return withCurrency(`${v} M`, currency)
    }
    if (opts.compact && abs >= 1e3) {
      return withCurrency(`${Math.round(n / 1000)} k`, currency)
    }
    return withCurrency(formatGrouped(n, currency.locale), currency)
  },

  moneyShort(n: number, currency: CurrencyDef): string {
    return this.money(n, currency, { compact: true })
  },

  pct(n: number, dp = 1): string {
    return (n * 100).toFixed(dp) + '%'
  },

  age(n: number): string {
    return Math.round(n).toString()
  },
}
