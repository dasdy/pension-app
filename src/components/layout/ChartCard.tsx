import { useId } from 'react'

export function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  const titleId = useId()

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
