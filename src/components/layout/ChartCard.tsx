export function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: React.ReactNode
}) {
  return (
    <div className="card card-pad">
      <div className="chart-card-title">{title}</div>
      {subtitle && <div className="chart-card-sub">{subtitle}</div>}
      <div className="chart-body">{children}</div>
    </div>
  )
}
