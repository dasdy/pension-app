import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import type { CompoundGrowthSplit } from './chartOptions/compoundWedge'
import { fmt } from '../../lib/format'
import { growthPillClass } from '../../lib/chartVerdicts'
import { moneyLabel } from './chartOptions/_shared'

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
  const { t } = useTranslation(['common', 'charts'])
  const pct = Math.round(growthPct)
  const pillClass = growthPillClass(growthPct)

  const verdict =
    total <= 0
      ? t('charts:compoundGrowth.empty')
      : t('charts:compoundGrowth.verdict', {
          total: fmt.moneyShort(total, currency),
          age: retireAge,
          money: moneyLabel(t, realMode, currency.symbol),
          growth: fmt.moneyShort(growth, currency),
          contributions: fmt.moneyShort(contributions, currency),
        })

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
      <span className={`pill ${pillClass}`}>{t('charts:compoundGrowth.pill', { pct })}</span>
      <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
    </div>
  )
}
