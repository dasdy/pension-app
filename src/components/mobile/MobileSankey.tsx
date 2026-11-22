import { getCountry } from '../../lib/countries'
import { resolveYearBenefits } from '../../lib/contributionBenefits'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { GlossaryHtml } from '../GlossaryHtml'

interface Props {
  appState: AppState
  summary: Summary
}

const W = 320
const L = 8
const INNER = W - L * 2
const BH = 22
const GAP = 8
const T1 = 50
const T2 = 152
const T3 = 254
const H = T3 + BH + 14

interface TierNode {
  key: string
  value: number
  color: string
  x: number
  w: number
}

function layout(nodes: Omit<TierNode, 'x' | 'w'>[]): TierNode[] {
  const tot = nodes.reduce((a, n) => a + n.value, 0) || 1
  const avail = INNER - Math.max(0, nodes.length - 1) * GAP
  let x = L
  return nodes.map((n) => {
    const w = Math.max(6, (n.value / tot) * avail)
    const out: TierNode = { ...n, x, w }
    x += w + GAP
    return out
  })
}

function ribbon(xa0: number, xa1: number, yTop: number, xb0: number, xb1: number, yBot: number) {
  const cy = (yTop + yBot) / 2
  return `M ${xa0} ${yTop} C ${xa0} ${cy} ${xb0} ${cy} ${xb0} ${yBot} L ${xb1} ${yBot} C ${xb1} ${cy} ${xa1} ${cy} ${xa1} ${yTop} Z`
}

export function MobileSankey({ appState, summary }: Props) {
  const { t } = useTranslation(['common', 'charts'])
  const country = getCountry(appState.countryId)
  const currency = country.currency

  // Same per-product source/inflow math as MoneyFlowSankey.tsx (kept inline for clarity).
  const yearBenefits = resolveYearBenefits(appState, 0)
  const ownByProduct: Record<string, number> = {}
  const bonusByProduct: Record<string, number> = {}
  const taxRefundByProduct: Record<string, number> = {}
  for (const p of country.products) {
    const monthly = appState.products[p.key]?.monthly ?? 0
    ownByProduct[p.key] = monthly
    if (yearBenefits?.byProduct[p.key]) {
      const b = yearBenefits.byProduct[p.key]
      bonusByProduct[p.key] = b.stateBonusMonthly + b.employerMatchMonthly
      taxRefundByProduct[p.key] = b.taxRefundMonthly
    } else {
      bonusByProduct[p.key] = 0
      taxRefundByProduct[p.key] = 0
    }
  }
  const totalOwn = country.products.reduce((a, p) => a + ownByProduct[p.key], 0)
  const totalBonus = country.products.reduce((a, p) => a + bonusByProduct[p.key], 0)

  const afterTax = appState.realMode ? summary.afterTaxReal : summary.afterTaxNom
  const stateIncome = appState.realMode ? summary.stateReal : summary.stateNom
  const drawByProduct = appState.realMode
    ? summary.grossDrawsByProductReal
    : summary.grossDrawsByProductNom
  const totalDraw = Object.values(drawByProduct).reduce((a, b) => a + b, 0)

  const productInflow: Record<string, number> = {}
  for (const p of country.products) {
    productInflow[p.key] = ownByProduct[p.key] + bonusByProduct[p.key] + taxRefundByProduct[p.key]
  }
  const visible = country.products.filter((p) => productInflow[p.key] > 0)

  const income: Record<string, number> = {}
  for (const p of visible) {
    const share = totalDraw > 0 ? (drawByProduct[p.key] ?? 0) / totalDraw : 0
    income[p.key] = share * afterTax
  }

  if (visible.length === 0) {
    return (
      <div
        style={{
          textAlign: 'center',
          color: 'var(--muted)',
          fontSize: 13,
          padding: '30px 0',
        }}
      >
        {t('charts:mobileSankey.empty')}
      </div>
    )
  }

  const sources = layout(
    totalBonus > 0
      ? [
          { key: 'salary', value: totalOwn, color: 'var(--ink)' },
          { key: 'bonus', value: totalBonus, color: 'var(--sage)' },
        ]
      : [{ key: 'salary', value: totalOwn, color: 'var(--ink)' }],
  )
  const mids = layout(
    visible.map((p) => ({ key: p.key, value: productInflow[p.key], color: p.accent })),
  )
  const incomeNodes = visible
    .filter((p) => income[p.key] > 0)
    .map((p) => ({ key: p.key, value: income[p.key], color: p.accent }))
  if (stateIncome > 0) {
    incomeNodes.push({ key: 'state', value: stateIncome, color: 'var(--ink)' })
  }
  const incomes = layout(incomeNodes)

  const srcMap = Object.fromEntries(sources.map((n) => [n.key, n]))
  const midMap = Object.fromEntries(mids.map((n) => [n.key, n]))
  const incMap = Object.fromEntries(incomes.map((n) => [n.key, n]))

  const sourceRibbons: { key: string; d: string; fill: string; opacity: number }[] = []
  const srcCursor: Record<string, number> = {}
  for (const s of sources) srcCursor[s.key] = s.x
  const midTop: Record<string, number> = {}
  for (const m of mids) midTop[m.key] = m.x

  for (const p of visible) {
    const mid = midMap[p.key]
    const o = ownByProduct[p.key]
    const b = bonusByProduct[p.key]
    const inf = productInflow[p.key]
    if (o > 0 && srcMap['salary']) {
      const srcW = totalOwn > 0 ? (o / totalOwn) * srcMap['salary'].w : 0
      const dstW = inf > 0 ? (o / inf) * mid.w : 0
      sourceRibbons.push({
        key: `${p.key}-sal`,
        d: ribbon(
          srcCursor['salary'],
          srcCursor['salary'] + srcW,
          T1 + BH,
          midTop[p.key],
          midTop[p.key] + dstW,
          T2,
        ),
        fill: p.accent,
        opacity: 0.24,
      })
      srcCursor['salary'] += srcW
      midTop[p.key] += dstW
    }
    if (b > 0 && srcMap['bonus']) {
      const srcW = totalBonus > 0 ? (b / totalBonus) * srcMap['bonus'].w : 0
      const dstW = inf > 0 ? (b / inf) * mid.w : 0
      sourceRibbons.push({
        key: `${p.key}-bon`,
        d: ribbon(
          srcCursor['bonus'],
          srcCursor['bonus'] + srcW,
          T1 + BH,
          midTop[p.key],
          midTop[p.key] + dstW,
          T2,
        ),
        fill: 'var(--sage)',
        opacity: 0.32,
      })
      srcCursor['bonus'] += srcW
    }
  }

  const productRibbons = visible
    .map((p) => {
      const mid = midMap[p.key]
      const inc = incMap[p.key]
      if (!inc) return null
      return {
        key: `prod-${p.key}`,
        d: ribbon(mid.x, mid.x + mid.w, T2 + BH, inc.x, inc.x + inc.w, T3),
        fill: p.accent,
        opacity: 0.24,
      }
    })
    .filter((r): r is { key: string; d: string; fill: string; opacity: number } => r !== null)

  const totalIncome = incomes.reduce((a, n) => a + n.value, 0)
  const stateNode = incMap['state']
  const ariaLabel = t('charts:mobileSankey.aria', { symbol: currency.symbol })
  const summaryParams = {
    own: fmt.moneyShort(totalOwn, currency),
    bonus: fmt.moneyShort(totalBonus, currency),
    count: summary.yearsToRetire,
    income: fmt.moneyShort(totalIncome, currency),
  }

  return (
    <div>
      <div
        style={{
          fontSize: 12.5,
          color: 'var(--ink-2)',
          lineHeight: 1.5,
          marginBottom: 12,
        }}
      >
        <GlossaryHtml
          html={
            totalBonus > 0
              ? t('charts:mobileSankey.summaryBonusHtml', summaryParams)
              : t('charts:mobileSankey.summaryHtml', summaryParams)
          }
        />
      </div>
      <figure aria-label={ariaLabel} style={{ margin: 0 }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" aria-hidden="true" style={{ display: 'block' }}>
          <text
            x={L}
            y={T1 - 10}
            fontFamily="JetBrains Mono, monospace"
            fontSize={9.5}
            letterSpacing="0.06em"
            fill="var(--muted)"
          >
            {t('charts:mobileSankey.putIn')}
          </text>
          <text
            x={L}
            y={T2 - 10}
            fontFamily="JetBrains Mono, monospace"
            fontSize={9.5}
            letterSpacing="0.06em"
            fill="var(--muted)"
          >
            {t('charts:mobileSankey.growsIn')}
          </text>
          <text
            x={L}
            y={T3 - 10}
            fontFamily="JetBrains Mono, monospace"
            fontSize={9.5}
            letterSpacing="0.06em"
            fill="var(--muted)"
          >
            {t('charts:mobileSankey.income', { age: appState.retireAge })}
          </text>
          {sourceRibbons.map((r) => (
            <path key={r.key} d={r.d} fill={r.fill} fillOpacity={r.opacity} />
          ))}
          {productRibbons.map((r) => (
            <path key={r.key} d={r.d} fill={r.fill} fillOpacity={r.opacity} />
          ))}
          {sources.map((n) => (
            <rect
              key={`src-${n.key}`}
              x={n.x}
              y={T1}
              width={n.w}
              height={BH}
              rx={3}
              fill={n.color}
            />
          ))}
          {mids.map((n) => (
            <rect
              key={`mid-${n.key}`}
              x={n.x}
              y={T2}
              width={n.w}
              height={BH}
              rx={3}
              fill={n.color}
            />
          ))}
          {incomes.map((n) => (
            <rect
              key={`inc-${n.key}`}
              x={n.x}
              y={T3}
              width={n.w}
              height={BH}
              rx={3}
              fill={n.color}
              fillOpacity={n.key === 'state' ? 0.85 : 1}
            />
          ))}
          {stateNode ? (
            <>
              <path
                d={`M ${stateNode.x + stateNode.w / 2} ${T2 + BH + 6} L ${stateNode.x + stateNode.w / 2} ${T3 - 1}`}
                stroke="var(--ink)"
                strokeWidth={1.3}
                strokeDasharray="2 3"
                fill="none"
              />
              <text
                x={stateNode.x + stateNode.w / 2 - 6}
                y={T2 + BH + 22}
                textAnchor="end"
                className="font-hand"
                fontSize={10.5}
                fill="var(--muted)"
              >
                {t('charts:mobileSankey.state')}
              </text>
            </>
          ) : null}
        </svg>
      </figure>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '6px 14px',
          marginTop: 13,
          borderTop: '1px dashed var(--hair)',
          paddingTop: 12,
        }}
      >
        {incomes.map((n) => {
          const productKey = country.products.find((p) => p.key === n.key)?.shortNameKey
          const label =
            n.key === 'state'
              ? t('charts:sankey.statePension')
              : productKey
                ? tMsg(t, productKey)
                : n.key
          return (
            <div
              key={`leg-${n.key}`}
              style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 2,
                  background: n.color,
                  opacity: n.key === 'state' ? 0.85 : 1,
                  flexShrink: 0,
                }}
              />
              <span style={{ color: 'var(--ink-2)', flex: 1, minWidth: 0 }}>{label}</span>
              <span className="num" style={{ color: 'var(--muted)', fontSize: 11 }}>
                {fmt.moneyShort(n.value, currency)}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
