import type { CurrencyDef } from '../../lib/countries/types'
import type { McBand } from '../../lib/monteCarlo'
import { fmt } from '../../lib/format'

interface Props {
  /** Monte Carlo band at the retirement date (`bands[yearsToRetire]`). Already deflated when realMode. */
  band: McBand
  retireAge: number
  /** Number of simulated paths (`MonteCarloResult.N`). */
  paths: number
  /** Deterministic portfolio at retirement (the dashboard headline), same money basis as the band. */
  deterministic: number
  /** Real vs nominal framing — the band is already deflated when true. */
  realMode: boolean
  currency: CurrencyDef
}

const COLUMNS: { label: string; key: keyof Pick<McBand, 'p05' | 'p25' | 'p50' | 'p75' | 'p95'> }[] =
  [
    { label: '5th', key: 'p05' },
    { label: '25th', key: 'p25' },
    { label: 'Median', key: 'p50' },
    { label: '75th', key: 'p75' },
    { label: '95th', key: 'p95' },
  ]

/**
 * Retirement-date wealth distribution: the percentile spread of the portfolio
 * *at retirement* across the simulated paths, taken straight from the Monte Carlo
 * band at `yearsToRetire`. Complements the ending-balance table (which is the pot
 * at life expectancy) by showing how much uncertainty sits in the starting pot
 * itself, and where the deterministic dashboard figure lands within that spread.
 * Portfolio only — the state pension is not in these paths.
 */
export function RetirementWealthReadout({
  band,
  retireAge,
  paths,
  deterministic,
  realMode,
  currency,
}: Props) {
  const moneyLabel = realMode ? "today's money" : `future ${currency.symbol}`
  // Where the single dashboard figure sits within the simulated spread.
  const position =
    deterministic < band.p25
      ? 'below the lower quartile'
      : deterministic > band.p75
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
              {fmt.moneyShort(band[key], currency)}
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
        Across the {paths} simulated paths the portfolio at age {retireAge} spans{' '}
        {fmt.moneyShort(band.p05, currency)} to {fmt.moneyShort(band.p95, currency)} ({moneyLabel}),
        with a median of {fmt.moneyShort(band.p50, currency)}. The dashboard&apos;s single figure of{' '}
        {fmt.moneyShort(deterministic, currency)} sits {position} of that spread.
      </p>
    </div>
  )
}
