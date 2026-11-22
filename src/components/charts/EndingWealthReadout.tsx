import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'
import { moneyLabel } from './chartOptions/_shared'

interface Props {
  /** Per-path ending balance at lifeExp (`MonteCarloResult.endingBalances`). */
  endingBalances: number[]
  /** Real vs nominal framing — the array is already deflated when true. */
  realMode: boolean
  lifeExp: number
  currency: CurrencyDef
}

const PERCENTILES = [
  { label: 'p10', p: 0.1 },
  { label: 'p25', p: 0.25 },
  { label: 'median', p: 0.5 },
  { label: 'p75', p: 0.75 },
  { label: 'p90', p: 0.9 },
] as const

/**
 * Terminal-wealth percentile table + plain-language framing for the ending-balance
 * histogram. Reports the spread of what's *left* at life expectancy across the
 * simulated paths (the bequest / cushion view), plus the share of paths that bottomed
 * out at zero. This is portfolio only — the state pension is not in these balances.
 */
export function EndingWealthReadout({ endingBalances, realMode, lifeExp, currency }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const n = endingBalances.length
  const sorted = [...endingBalances].sort((a, b) => a - b)
  const q = (p: number) => sorted[Math.min(n - 1, Math.floor(n * p))]
  const median = q(0.5)
  const nothingLeft = endingBalances.filter((v) => v <= 0).length
  const nothingPct = n > 0 ? Math.round((nothingLeft / n) * 100) : 0

  const verdict =
    median <= 0
      ? t('charts:endingWealth.dry', { count: n, age: lifeExp })
      : t('charts:endingWealth.median', {
          median: fmt.moneyShort(median, currency),
          money: moneyLabel(t, realMode, currency.symbol),
          age: lifeExp,
          pct: nothingPct,
          count: n,
        })

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        marginTop: 12,
        padding: '10px 12px',
        background: 'var(--bg-2)',
        border: '1px solid var(--hair)',
        borderRadius: 6,
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${PERCENTILES.length}, 1fr)`,
          gap: 8,
        }}
      >
        {PERCENTILES.map(({ label, p }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase' }}>
              {t(`charts:shared.percentile.${label}`)}
            </div>
            <div className="num" style={{ fontWeight: 600, fontSize: 13 }}>
              {fmt.moneyShort(q(p), currency)}
            </div>
          </div>
        ))}
      </div>
      <p
        style={{
          fontSize: 12,
          color: 'var(--ink-2)',
          lineHeight: 1.5,
          margin: 0,
          borderTop: '1px dashed var(--hair)',
          paddingTop: 8,
        }}
      >
        {verdict}
      </p>
    </div>
  )
}
