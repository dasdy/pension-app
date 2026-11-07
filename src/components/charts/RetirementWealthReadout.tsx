import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import type { McBand } from '../../lib/monteCarlo'
import { fmt } from '../../lib/format'
import { moneyLabel, quartilePosition } from './chartOptions/_shared'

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

const COLUMNS = [
  { label: 'p5', key: 'p05' },
  { label: 'p25', key: 'p25' },
  { label: 'median', key: 'p50' },
  { label: 'p75', key: 'p75' },
  { label: 'p95', key: 'p95' },
] as const satisfies readonly { label: string; key: keyof McBand }[]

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
  const { t } = useTranslation(['common', 'charts'])
  const m = (v: number) => fmt.moneyShort(v, currency)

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
              {t(`charts:shared.percentile.${label}`)}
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
        {t('charts:retireWealthReadout.text', {
          count: paths,
          age: retireAge,
          p5: m(band.p05),
          p95: m(band.p95),
          money: moneyLabel(t, realMode, currency.symbol),
          median: m(band.p50),
          deterministic: m(deterministic),
          // Where the single dashboard figure sits within the simulated spread.
          position: quartilePosition(t, deterministic, band),
        })}
      </p>
    </div>
  )
}
