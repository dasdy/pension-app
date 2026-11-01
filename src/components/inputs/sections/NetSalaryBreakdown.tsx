import type { CurrencyDef } from '../../../lib/countries/types'
import { fmt } from '../../../lib/format'
import type { SalaryBreakdown } from '../../../lib/salaryBreakdown'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../../i18n/msg'

export function NetSalaryBreakdown({
  breakdown,
  currency,
}: {
  breakdown: SalaryBreakdown
  currency: CurrencyDef
}) {
  const { t } = useTranslation(['common', 'inputs'])
  const { net, segments } = breakdown
  const labelOf = (seg: (typeof segments)[number]) => tMsg(t, seg.label)
  if (net <= 0) return null

  return (
    <div className="salary-breakdown" aria-label={t('inputs:salaryBreakdown.title')}>
      <div className="salary-breakdown-head">
        <span className="salary-breakdown-title">{t('inputs:salaryBreakdown.title')}</span>
        <span className="salary-breakdown-total num">{fmt.money(net, currency)}</span>
      </div>
      <figure className="salary-breakdown-track" aria-label={t('inputs:salaryBreakdown.track')}>
        {segments.map((seg) => {
          const pct = (seg.amount / net) * 100
          const pctText = `${pct.toFixed(1)}%`
          const className =
            seg.kind === 'discretionary'
              ? 'salary-breakdown-seg salary-breakdown-stripes'
              : 'salary-breakdown-seg'
          return (
            <span
              key={seg.id}
              className={className}
              style={{ flexBasis: `${pct}%`, background: seg.color }}
              title={t('inputs:salaryBreakdown.segment', {
                label: labelOf(seg),
                amount: fmt.money(seg.amount, currency),
                pct: pctText,
              })}
              data-segment-id={seg.id}
            />
          )
        })}
      </figure>
      <ul className="salary-breakdown-legend" aria-label={t('inputs:salaryBreakdown.legend')}>
        {segments.map((seg) => (
          <li key={seg.id} className="salary-breakdown-chip" data-chip-id={seg.id}>
            <span
              className={
                seg.kind === 'discretionary'
                  ? 'salary-breakdown-chip-dot salary-breakdown-stripes'
                  : 'salary-breakdown-chip-dot'
              }
              style={{ background: seg.color }}
              aria-hidden
            />
            <span className="salary-breakdown-chip-label">{labelOf(seg)}</span>
            <span className="salary-breakdown-chip-amount num">
              {fmt.money(seg.amount, currency)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
