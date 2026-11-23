import type { ReactNode } from 'react'

/**
 * One figure in a `<dl>` of KPIs (`.kpi-grid`, `.kpi-tiles`): label, value, optional sub line.
 * `hero` is the dominant total. Extra `<dd className="kpi-sub">` lines go in `children`.
 */
export function KpiTile({
  label,
  value,
  sub,
  hero = false,
  children,
}: {
  label: ReactNode
  value: ReactNode
  sub?: ReactNode
  hero?: boolean
  children?: ReactNode
}) {
  return (
    <div className={hero ? 'kpi-hero' : undefined}>
      <dt className="kpi-label">{label}</dt>
      <dd className={hero ? 'kpi-value big' : 'kpi-value'}>{value}</dd>
      {sub !== undefined && <dd className="kpi-sub">{sub}</dd>}
      {children}
    </div>
  )
}
