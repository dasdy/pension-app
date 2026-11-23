import type { ReactNode } from 'react'

export interface SegmentOption<V> {
  value: V
  /** Visible content of the segment. */
  label: ReactNode
  /** Accessible name, when the visible label is an icon or a short form. */
  ariaLabel?: string | undefined
  title?: string | undefined
  lang?: string | undefined
}

/**
 * The segmented pill (`.real-toggle`): a `<fieldset>` with a screen-reader legend and one
 * `aria-pressed` button per option. Every two- or three-way switch in the app uses it (money
 * basis, language, theme, salary period, FI target, tornado metric).
 */
export function SegmentedToggle<V extends string | boolean>({
  legend,
  options,
  value,
  onChange,
  className,
}: {
  legend: string
  options: readonly SegmentOption<V>[]
  value: V
  onChange: (value: V) => void
  /** Extra class for a variant (`language-switch`, `salary-period-toggle`, …). */
  className?: string | undefined
}) {
  return (
    <fieldset className={className ? `real-toggle ${className}` : 'real-toggle'}>
      <legend className="sr-only">{legend}</legend>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            className={on ? 'rt-btn on' : 'rt-btn'}
            aria-pressed={on}
            aria-label={o.ariaLabel}
            title={o.title}
            lang={o.lang}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        )
      })}
    </fieldset>
  )
}
