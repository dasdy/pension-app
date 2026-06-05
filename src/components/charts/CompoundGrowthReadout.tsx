import type { CurrencyDef } from '../../lib/countries/types'
import type { CompoundGrowthSplit } from './chartOptions/compoundWedge'
import { fmt } from '../../lib/format'
import { growthPillClass } from '../../lib/chartVerdicts'

interface Props extends CompoundGrowthSplit {
  /** Real vs nominal framing — the split is already deflated when true. */
  realMode: boolean
  retireAge: number
  currency: CurrencyDef
}

/**
 * Plain-language headline for the compound-wedge chart: how much of the projected
 * pot at retirement is compound growth rather than money the user put in. Numbers
 * come from `compoundGrowthSplit`, so they always match the chart above.
 */
export function CompoundGrowthReadout({
  contributions,
  growth,
  total,
  growthPct,
  realMode,
  retireAge,
  currency,
}: Props) {
  const pct = Math.round(growthPct)
  const moneyLabel = realMode ? "today's money" : `future ${currency.symbol}`
  const pillClass = growthPillClass(growthPct)

  const verdict =
    total <= 0
      ? 'No projected pot to break down yet — check your contributions and returns.'
      : `Of your ${fmt.moneyShort(total, currency)} pot at age ${retireAge} (${moneyLabel}), ${fmt.moneyShort(
          growth,
          currency,
        )} is compound growth and ${fmt.moneyShort(contributions, currency)} is money you put in.`

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginTop: 12,
        padding: '10px 12px',
        background: 'var(--bg-2)',
        border: '1px solid var(--hair)',
        borderRadius: 6,
      }}
    >
      <span className={`pill ${pillClass}`}>Growth {pct}%</span>
      <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
    </div>
  )
}
