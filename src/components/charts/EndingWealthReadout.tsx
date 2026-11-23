import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'
import { moneyLabel } from './chartOptions/_shared'
import { PercentileStrip, ReadoutBox, ReadoutText } from './ReadoutBox'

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
    <ReadoutBox>
      <PercentileStrip
        currency={currency}
        cells={PERCENTILES.map((c) => ({
          label: t(`charts:shared.percentile.${c.label}`),
          value: q(c.p),
        }))}
      />
      <ReadoutText foot>{verdict}</ReadoutText>
    </ReadoutBox>
  )
}
