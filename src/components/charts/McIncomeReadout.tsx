import type { CurrencyDef } from '../../lib/countries/types'
import type { McIncomePercentiles } from '../../lib/mcIncome'
import { fmt } from '../../lib/format'

interface Props {
  income: McIncomePercentiles
  /** Number of simulated paths (`MonteCarloResult.N`). */
  paths: number
  /** Real vs nominal framing — the underlying band/draw are already in this basis. */
  realMode: boolean
  currency: CurrencyDef
}

const COLUMNS: {
  label: string
  key: keyof Pick<McIncomePercentiles, 'p05' | 'p25' | 'p50' | 'p75' | 'p95'>
}[] = [
  { label: '5th', key: 'p05' },
  { label: '25th', key: 'p25' },
  { label: 'Median', key: 'p50' },
  { label: '75th', key: 'p75' },
  { label: '95th', key: 'p95' },
]

/**
 * Monte Carlo income spread: the percentile range of *monthly retirement income*
 * implied by each simulated retirement-date pot under the plan's draw rule, plus the
 * fixed state-pension floor. Complements the wealth tables (which report balances) by
 * expressing uncertainty in the number people actually plan around — income.
 */
export function McIncomeReadout({ income, paths, realMode, currency }: Props) {
  const moneyLabel = realMode ? "today's money" : `future ${currency.symbol}`
  const position =
    income.deterministicTotal < income.p25
      ? 'below the lower quartile'
      : income.deterministicTotal > income.p75
        ? 'above the upper quartile'
        : 'inside the middle half'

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
          gridTemplateColumns: `repeat(${COLUMNS.length}, 1fr)`,
          gap: 8,
        }}
      >
        {COLUMNS.map(({ label, key }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <div style={{ color: 'var(--muted)', fontSize: 10, textTransform: 'uppercase' }}>
              {label}
            </div>
            <div className="num" style={{ fontWeight: 600, fontSize: 13 }}>
              {fmt.moneyShort(income[key], currency)}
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
        Across the {paths} simulated paths, total monthly income at retirement could range from{' '}
        {fmt.moneyShort(income.p05, currency)} to {fmt.moneyShort(income.p95, currency)} (
        {moneyLabel}
        ), with a median of {fmt.moneyShort(income.p50, currency)}. The state pension adds a fixed{' '}
        {fmt.moneyShort(income.statePension, currency)}/mo regardless of markets; the rest is drawn
        from the portfolio. The dashboard&apos;s single figure of{' '}
        {fmt.moneyShort(income.deterministicTotal, currency)} sits {position} of that spread. This
        reflects how your <em>starting</em> pot might vary; the survival and depletion cards cover
        the risk to income once drawdown is under way.
      </p>
    </div>
  )
}
