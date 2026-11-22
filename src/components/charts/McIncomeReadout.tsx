import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../../lib/countries/types'
import type { McIncomePercentiles } from '../../lib/mcIncome'
import { fmt } from '../../lib/format'
import { GlossaryHtml } from '../GlossaryHtml'
import { moneyLabel, quartilePosition } from './chartOptions/_shared'

interface Props {
  income: McIncomePercentiles
  /** Number of simulated paths (`MonteCarloResult.N`). */
  paths: number
  /** Real vs nominal framing — the underlying band/draw are already in this basis. */
  realMode: boolean
  currency: CurrencyDef
}

const COLUMNS = [
  { label: 'p5', key: 'p05' },
  { label: 'p25', key: 'p25' },
  { label: 'median', key: 'p50' },
  { label: 'p75', key: 'p75' },
  { label: 'p95', key: 'p95' },
] as const satisfies readonly { label: string; key: keyof McIncomePercentiles }[]

/**
 * Monte Carlo income spread: the percentile range of *monthly retirement income*
 * implied by each simulated retirement-date pot under the plan's draw rule, plus the
 * fixed state-pension floor. Complements the wealth tables (which report balances) by
 * expressing uncertainty in the number people actually plan around — income.
 */
export function McIncomeReadout({ income, paths, realMode, currency }: Props) {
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
            <div style={{ color: 'var(--muted)', fontSize: 12, textTransform: 'uppercase' }}>
              {t(`charts:shared.percentile.${label}`)}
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
        <GlossaryHtml
          html={t('charts:mcIncomeReadout.textHtml', {
            count: paths,
            p5: m(income.p05),
            p95: m(income.p95),
            money: moneyLabel(t, realMode, currency.symbol),
            median: m(income.p50),
            state: m(income.statePension),
            deterministic: m(income.deterministicTotal),
            position: quartilePosition(t, income.deterministicTotal, income),
          })}
        />
      </p>
    </div>
  )
}
