export const fmt = {
  kc(n: number, opts: { compact?: boolean } = {}): string {
    if (!Number.isFinite(n)) return '—'
    const abs = Math.abs(n)
    if (opts.compact && abs >= 1e6)
      return (n / 1e6).toFixed(abs >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + ' M Kč'
    if (opts.compact && abs >= 1e3) return Math.round(n / 1000) + ' k Kč'
    const s = Math.round(n).toString()
    const parts = s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
    return parts + ' Kč'
  },
  kcShort(n: number): string {
    return this.kc(n, { compact: true })
  },
  pct(n: number, dp = 1): string {
    return (n * 100).toFixed(dp) + '%'
  },
  age(n: number): string {
    return Math.round(n).toString()
  },
}
