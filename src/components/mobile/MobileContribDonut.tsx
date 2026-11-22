import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, PickedSummary } from '../../lib/types'
import { useTranslation } from 'react-i18next'
import { productShortName } from '../../i18n/countryText'
import { font, fontSans } from '../charts/chartOptions/_shared'

interface Props {
  appState: AppState
  picked: PickedSummary
  mode: 'contributions' | 'retirementFv'
}

const W = 300
const H = 200
const CX = 150
const CY = 100
const R_OUT = 78
const R_IN = 50

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

export function MobileContribDonut({ appState, picked, mode }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const country = getCountry(appState.countryId)
  const products = country.products
  const currency = country.currency

  const segs = products
    .map((p) => ({
      p,
      v:
        mode === 'contributions'
          ? (appState.products[p.key]?.monthly ?? 0)
          : (picked.fvByProduct[p.key] ?? 0),
    }))
    .filter((s) => s.v > 0)

  const total = segs.reduce((a, s) => a + s.v, 0)

  let a0 = -90
  const paths = segs.map((s) => {
    const sweep = (s.v / total) * 360
    const a1 = a0 + sweep
    const large = sweep > 180 ? 1 : 0
    const p0 = polar(CX, CY, R_OUT, a0)
    const p1 = polar(CX, CY, R_OUT, a1)
    const pi1 = polar(CX, CY, R_IN, a1)
    const pi0 = polar(CX, CY, R_IN, a0)
    const d = `M${p0.x} ${p0.y} A${R_OUT} ${R_OUT} 0 ${large} 1 ${p1.x} ${p1.y} L${pi1.x} ${pi1.y} A${R_IN} ${R_IN} 0 ${large} 0 ${pi0.x} ${pi0.y} Z`
    a0 = a1
    return { d, color: s.p.accent, key: s.p.key }
  })

  const centerSub =
    mode === 'contributions' ? t('charts:donut.perMonth') : t('charts:donut.atRetirement')
  const totalLabel = fmt.moneyShort(total, currency)

  const ariaLabel =
    mode === 'contributions'
      ? t('charts:donut.ariaContributions', { total: fmt.money(total, currency) })
      : t('charts:donut.ariaRetirement', { total: fmt.money(total, currency) })

  return (
    <figure aria-label={ariaLabel} style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-hidden="true" style={{ display: 'block' }}>
        {total <= 0 ? (
          <circle
            cx={CX}
            cy={CY}
            r={(R_OUT + R_IN) / 2}
            fill="none"
            stroke="var(--bg-2)"
            strokeWidth={R_OUT - R_IN}
          />
        ) : (
          paths.map((p) => <path key={p.key} d={p.d} fill={p.color} fillOpacity={0.92} />)
        )}
        <text
          x={CX}
          y={CY - 4}
          textAnchor="middle"
          fontFamily={font}
          fontSize={20}
          fontWeight={600}
          fill="var(--ink)"
        >
          {totalLabel}
        </text>
        <text
          x={CX}
          y={CY + 14}
          textAnchor="middle"
          fontFamily={fontSans}
          fontSize={12}
          fill="var(--muted)"
        >
          {centerSub}
        </text>
      </svg>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '6px 14px',
          marginTop: 6,
        }}
      >
        {segs.map((s) => (
          <div
            key={s.p.key}
            style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5 }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 2,
                background: s.p.accent,
                flexShrink: 0,
              }}
            />
            <span style={{ color: 'var(--ink-2)', flex: 1, minWidth: 0 }}>
              {productShortName(t, s.p)}
            </span>
            <span className="num" style={{ color: 'var(--muted)', fontSize: 12 }}>
              {fmt.pct(s.v / total, 0, currency.locale)}
            </span>
          </div>
        ))}
      </div>
    </figure>
  )
}
