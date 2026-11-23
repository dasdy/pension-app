import type { ReactNode } from 'react'
import type { CurrencyDef } from '../../lib/countries/types'
import { fmt } from '../../lib/format'

/**
 * The inset under a chart that states its result in words (`.readout-box`: `--bg-2`, no border).
 * `row` lays a pill and its sentence side by side instead of stacking sections.
 */
export function ReadoutBox({ row = false, children }: { row?: boolean; children: ReactNode }) {
  return <div className={row ? 'readout-box is-row' : 'readout-box'}>{children}</div>
}

/** A pill and the sentence that explains it, on one line. `foot` adds the dashed divider above. */
export function ReadoutPillRow({
  foot = false,
  children,
}: {
  foot?: boolean
  children: ReactNode
}) {
  return (
    <div className={foot ? 'readout-pill-row readout-foot' : 'readout-pill-row'}>{children}</div>
  )
}

/** Readout prose. `foot` puts it below a dashed divider (after a strip or table). */
export function ReadoutText({ foot = false, children }: { foot?: boolean; children: ReactNode }) {
  return <p className={foot ? 'readout-text readout-foot' : 'readout-text'}>{children}</p>
}

/** One column per percentile: an uppercase label over a short money figure. */
export function PercentileStrip({
  cells,
  currency,
}: {
  cells: readonly { label: string; value: number }[]
  currency: CurrencyDef
}) {
  return (
    <div className="pct-strip">
      {cells.map(({ label, value }) => (
        <div key={label}>
          <div className="pct-strip-label">{label}</div>
          <div className="num pct-strip-value">{fmt.moneyShort(value, currency)}</div>
        </div>
      ))}
    </div>
  )
}
