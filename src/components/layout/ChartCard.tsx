import { useId, type ReactNode } from 'react'

/**
 * A titled card around a chart. `variant="mobile"` is the mobile canvas card (`.m-card`, the
 * title and subtitle in a header); the default is the desktop `.card`.
 */
export function ChartCard({
  title,
  subtitle,
  variant = 'desktop',
  children,
}: {
  title: string
  subtitle?: string | undefined
  variant?: 'desktop' | 'mobile'
  children: ReactNode
}) {
  const titleId = useId()

  if (variant === 'mobile') {
    return (
      <section className="m-card" aria-labelledby={titleId}>
        <header className="m-card-head">
          <h2 id={titleId} className="m-card-title">
            {title}
          </h2>
          {subtitle ? <p className="m-card-sub">{subtitle}</p> : null}
        </header>
        <div>{children}</div>
      </section>
    )
  }

  return (
    <section className="card card-pad" aria-labelledby={titleId}>
      <h2 id={titleId} className="chart-card-title">
        {title}
      </h2>
      {subtitle && <p className="chart-card-sub">{subtitle}</p>}
      <div className="chart-body">{children}</div>
    </section>
  )
}

/**
 * A titled prose card (Assumptions, FAQ): roomier padding, no chart body. A lead paragraph goes
 * first in `children` as `<p className="chart-card-sub prose-card-lead">`.
 */
export function ProseCard({ title, children }: { title: string; children: ReactNode }) {
  const titleId = useId()
  return (
    <section className="card card-pad-lg assumptions-section" aria-labelledby={titleId}>
      <h2 id={titleId} className="chart-card-title assumptions-section-title">
        {title}
      </h2>
      {children}
    </section>
  )
}
