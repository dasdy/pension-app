import type { CurrencyDef } from '../../../lib/countries/types'
import { fmt } from '../../../lib/format'
import type { SalaryBreakdown } from '../../../lib/salaryBreakdown'

export function NetSalaryBreakdown({
  breakdown,
  currency,
}: {
  breakdown: SalaryBreakdown
  currency: CurrencyDef
}) {
  const { net, segments } = breakdown
  if (net <= 0) return null

  return (
    <div className="salary-breakdown" aria-label="Net salary breakdown">
      <div className="salary-breakdown-head">
        <span className="salary-breakdown-title">Net salary breakdown</span>
        <span className="salary-breakdown-total num">{fmt.money(net, currency)}</span>
      </div>
      <div className="salary-breakdown-track" role="img" aria-label="Net salary allocation bar">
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
              title={`${seg.label} — ${fmt.money(seg.amount, currency)} (${pctText})`}
              data-segment-id={seg.id}
            />
          )
        })}
      </div>
      <ul className="salary-breakdown-legend" aria-label="Net salary breakdown legend">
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
            <span className="salary-breakdown-chip-label">{seg.label}</span>
            <span className="salary-breakdown-chip-amount num">
              {fmt.money(seg.amount, currency)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
