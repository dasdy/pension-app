import type { ReactNode } from 'react'

export type InputsLayout = 'sidebar' | 'grid'

export function InputSection({
  layout,
  title,
  subtitle,
  defaultOpen = false,
  spanFull = false,
  children,
}: {
  layout: InputsLayout
  title: string
  subtitle?: string
  defaultOpen?: boolean
  spanFull?: boolean
  children: ReactNode
}) {
  if (layout === 'grid') {
    const cardClass = spanFull
      ? 'input-card card card-pad-lg contributions-card'
      : 'input-card card card-pad-lg'
    return (
      <section className={cardClass}>
        <header className="input-card-header">
          <h2 className="input-card-title">{title}</h2>
          {subtitle ? <p className="input-card-subtitle">{subtitle}</p> : null}
        </header>
        <div className="input-card-body sec-body">{children}</div>
      </section>
    )
  }

  return (
    <details className="sec" open={defaultOpen}>
      <summary>
        <span className="sec-title">{title}</span>
        <span className="sec-caret" aria-hidden />
      </summary>
      <div className="sec-body">{children}</div>
    </details>
  )
}
