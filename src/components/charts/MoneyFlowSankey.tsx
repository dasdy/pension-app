import type { ReactNode } from 'react'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { resolveYearBenefits } from '../../lib/contributionBenefits'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'

const W = 1180
const H = 520
const PAD = { top: 50, bottom: 30 }

function flowPath(x1: number, y1: number, h1: number, x2: number, y2: number, h2: number) {
  const cx1 = x1 + (x2 - x1) * 0.5
  const top = `M ${x1} ${y1} C ${cx1} ${y1} ${cx1} ${y2} ${x2} ${y2}`
  const bot = `L ${x2} ${y2 + h2} C ${cx1} ${y2 + h2} ${cx1} ${y1 + h1} ${x1} ${y1 + h1} Z`
  return `${top} ${bot}`
}

export function MoneyFlowSankey({ state, summary }: { state: AppState; summary: Summary }) {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const colSalaryX = 80
  const colProductsX = 460
  const colIncomeX = 920
  const nodeWidth = 18

  const yearBenefits = resolveYearBenefits(state, 0)
  const bonusByProduct: Record<string, number> = {}
  const taxRefundByProduct: Record<string, number> = {}
  for (const p of country.products) {
    const monthly = state.products[p.key]?.monthly ?? 0
    if (yearBenefits?.byProduct[p.key]) {
      const b = yearBenefits.byProduct[p.key]
      bonusByProduct[p.key] = b.stateBonusMonthly + b.employerMatchMonthly
      taxRefundByProduct[p.key] = b.taxRefundMonthly
    } else {
      bonusByProduct[p.key] = calc.productBonus(p, monthly, state, 0)
      taxRefundByProduct[p.key] = 0
    }
  }
  const totalOwnContrib = country.products.reduce(
    (a, p) => a + (state.products[p.key]?.monthly ?? 0),
    0,
  )
  const totalBonus = Object.values(bonusByProduct).reduce((a, b) => a + b, 0)

  const afterTax = state.realMode ? summary.afterTaxReal : summary.afterTaxNom
  const fvMap = state.realMode ? summary.fvByProductReal : summary.fvByProduct
  // Split income ribbons by actual lifetime draws, not retirement-day balance
  // share — under taxableFirst / taxEfficient the two diverge.
  const drawByProduct = state.realMode
    ? summary.grossDrawsByProductReal
    : summary.grossDrawsByProductNom
  const totalDraw = Object.values(drawByProduct).reduce((a, b) => a + b, 0)

  const incomeByProd = country.products.map((p) => {
    const share = totalDraw > 0 ? (drawByProduct[p.key] ?? 0) / totalDraw : 0
    return { key: p.key, p, value: share * afterTax }
  })
  const stateIncome = state.realMode ? summary.stateReal : summary.stateNom

  const usableH = H - PAD.top - PAD.bottom
  const minNodeH = 8

  const totalLeft = totalOwnContrib + totalBonus
  const salaryNodeH = Math.max(40, (totalOwnContrib / Math.max(totalLeft, 1)) * usableH * 0.92)
  const stateBonusNodeH =
    totalBonus > 0 ? Math.max(20, (totalBonus / Math.max(totalLeft, 1)) * usableH * 0.92) : 0
  const salaryNodeY = PAD.top
  const stateBonusNodeY = salaryNodeY + salaryNodeH + 24

  const productInflow: Record<string, number> = {}
  country.products.forEach((p) => {
    productInflow[p.key] =
      (state.products[p.key]?.monthly ?? 0) + bonusByProduct[p.key] + taxRefundByProduct[p.key]
  })
  const visibleProducts = country.products.filter((p) => productInflow[p.key] > 0)
  const totalMid = Object.values(productInflow).reduce((a, b) => a + b, 0)
  const midGap = 10
  const midScale =
    (usableH - Math.max(0, visibleProducts.length - 1) * midGap) / Math.max(1, totalMid)
  let midY = PAD.top
  const productLayout: Record<string, { y: number; h: number }> = {}
  visibleProducts.forEach((p) => {
    const h = Math.max(minNodeH, productInflow[p.key] * midScale)
    productLayout[p.key] = { y: midY, h }
    midY += h + midGap
  })

  const rightNodes = [
    ...incomeByProd
      .filter((n) => n.value > 0)
      .map((n) => ({
        key: n.key,
        value: n.value,
        color: n.p.accent,
        label: n.p.shortName,
      })),
    ...(stateIncome > 0
      ? [{ key: 'state' as const, value: stateIncome, color: '#1f1d1a', label: 'State pension' }]
      : []),
  ]
  const totalRight = rightNodes.reduce((a, b) => a + b.value, 0)
  const rightGap = 10
  const rightScale =
    (usableH - Math.max(0, rightNodes.length - 1) * rightGap) / Math.max(1, totalRight)
  let rightY = PAD.top
  const rightLayout: Record<string, { y: number; h: number }> = {}
  rightNodes.forEach((n) => {
    const h = Math.max(minNodeH, n.value * rightScale)
    rightLayout[n.key] = { y: rightY, h }
    rightY += h + rightGap
  })

  const leftMidPaths: ReactNode[] = []
  let salaryCursor = salaryNodeY
  let bonusCursor = stateBonusNodeY
  visibleProducts.forEach((p) => {
    const ownVal = state.products[p.key]?.monthly ?? 0
    const bonusVal = bonusByProduct[p.key]
    const mid = productLayout[p.key]
    const totalInflow = ownVal + bonusVal
    const salPortion = totalInflow > 0 ? (ownVal / totalInflow) * mid.h : 0
    const bonusPortion = mid.h - salPortion
    if (ownVal > 0 && salPortion > 0) {
      const fromH = (ownVal / Math.max(totalOwnContrib, 1)) * salaryNodeH
      leftMidPaths.push(
        <path
          key={`${p.key}-sal`}
          d={flowPath(colSalaryX + nodeWidth, salaryCursor, fromH, colProductsX, mid.y, salPortion)}
          fill={p.accent}
          fillOpacity={0.22}
          stroke={p.accent}
          strokeOpacity={0.35}
          strokeWidth={0.5}
        />,
      )
      salaryCursor += fromH
    }
    if (bonusVal > 0 && bonusPortion > 0 && totalBonus > 0) {
      const fromH = (bonusVal / Math.max(totalBonus, 1)) * stateBonusNodeH
      leftMidPaths.push(
        <path
          key={`${p.key}-bon`}
          d={flowPath(
            colSalaryX + nodeWidth,
            bonusCursor,
            fromH,
            colProductsX,
            mid.y + salPortion,
            bonusPortion,
          )}
          fill="var(--sage)"
          fillOpacity={0.28}
          stroke="var(--sage)"
          strokeOpacity={0.4}
          strokeWidth={0.5}
        />,
      )
      bonusCursor += fromH
    }
  })

  const stL = rightLayout['state']

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label={`Money flow from gross salary through investment products to retirement income in ${currency.symbol}.`}
      style={{ display: 'block', minHeight: 460 }}
    >
      <title>Salary to products to retirement income flow</title>
      <text
        x={colSalaryX + nodeWidth / 2}
        y={22}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight={600}
        fontSize={13}
        fill="var(--ink)"
      >
        SOURCES
      </text>
      <text
        x={colSalaryX + nodeWidth / 2}
        y={38}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize={11}
        fill="var(--muted)"
      >
        where money comes from
      </text>
      <text
        x={colProductsX + nodeWidth / 2}
        y={22}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight={600}
        fontSize={13}
        fill="var(--ink)"
      >
        PRODUCTS
      </text>
      <text
        x={colProductsX + nodeWidth / 2}
        y={38}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize={11}
        fill="var(--muted)"
      >
        where it grows
      </text>
      <text
        x={colIncomeX + nodeWidth / 2}
        y={22}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight={600}
        fontSize={13}
        fill="var(--ink)"
      >
        INCOME @ {state.retireAge}
      </text>
      <text
        x={colIncomeX + nodeWidth / 2}
        y={38}
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize={11}
        fill="var(--muted)"
      >
        monthly, {state.realMode ? `today's ${currency.symbol}` : `future ${currency.symbol}`}
      </text>

      <rect
        x={colSalaryX}
        y={salaryNodeY}
        width={nodeWidth}
        height={salaryNodeH}
        fill="var(--ink)"
        rx={2}
      />
      <text
        x={colSalaryX - 10}
        y={salaryNodeY + 16}
        textAnchor="end"
        fontFamily="Inter, system-ui, sans-serif"
        fontWeight={600}
        fontSize={13}
        fill="var(--ink)"
      >
        Your salary
      </text>
      <text
        x={colSalaryX - 10}
        y={salaryNodeY + 32}
        textAnchor="end"
        fontFamily="JetBrains Mono, monospace"
        fontSize={11}
        fill="var(--muted)"
      >
        {fmt.money(totalOwnContrib, currency)}/mo invested
      </text>
      <text
        x={colSalaryX - 10}
        y={salaryNodeY + 48}
        textAnchor="end"
        className="font-hand"
        fontSize={14}
        fill="var(--muted)"
      >
        of {fmt.moneyShort(state.salary, currency)} gross
      </text>

      {totalBonus > 0 && (
        <>
          <rect
            x={colSalaryX}
            y={stateBonusNodeY}
            width={nodeWidth}
            height={stateBonusNodeH}
            fill="var(--sage)"
            rx={2}
          />
          <text
            x={colSalaryX - 10}
            y={stateBonusNodeY + 14}
            textAnchor="end"
            fontFamily="Inter, system-ui, sans-serif"
            fontWeight={600}
            fontSize={13}
            fill="var(--sage)"
          >
            State bonus
          </text>
          <text
            x={colSalaryX - 10}
            y={stateBonusNodeY + 30}
            textAnchor="end"
            fontFamily="JetBrains Mono, monospace"
            fontSize={11}
            fill="var(--muted)"
          >
            +{fmt.money(totalBonus, currency)}/mo
          </text>
        </>
      )}

      {visibleProducts.map((p) => {
        const { y, h } = productLayout[p.key]
        const labelX = colProductsX + nodeWidth + 8
        return (
          <g key={p.key}>
            <rect x={colProductsX} y={y} width={nodeWidth} height={h} fill={p.accent} rx={2} />
            <text
              x={labelX}
              y={y + 14}
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight={600}
              fontSize={12}
              fill={p.accent}
            >
              {p.shortName}
            </text>
            <text
              x={labelX}
              y={y + 28}
              fontFamily="JetBrains Mono, monospace"
              fontSize={11}
              fill="var(--muted)"
            >
              {fmt.money(productInflow[p.key], currency)}/mo in
            </text>
            {h > 50 && (
              <text
                x={labelX}
                y={y + h - 6}
                fontFamily="JetBrains Mono, monospace"
                fontSize={10}
                fill="var(--muted)"
              >
                → {fmt.moneyShort(fvMap[p.key] ?? 0, currency)}
              </text>
            )}
          </g>
        )
      })}

      {rightNodes.map((n) => {
        const { y, h } = rightLayout[n.key]
        const labelX = colIncomeX + nodeWidth + 8
        return (
          <g key={n.key}>
            <rect x={colIncomeX} y={y} width={nodeWidth} height={h} fill={n.color} rx={2} />
            <text
              x={labelX}
              y={y + 14}
              fontFamily="Inter, system-ui, sans-serif"
              fontWeight={600}
              fontSize={12}
              fill={n.color}
            >
              {n.label}
            </text>
            <text
              x={labelX}
              y={y + 28}
              fontFamily="JetBrains Mono, monospace"
              fontSize={11}
              fill="var(--muted)"
            >
              {fmt.money(n.value, currency)}/mo
            </text>
          </g>
        )
      })}

      <g>{leftMidPaths}</g>

      {visibleProducts.map((p) => {
        const mid = productLayout[p.key]
        const right = rightLayout[p.key]
        if (!right) return null
        return (
          <path
            key={`flow-mr-${p.key}`}
            d={flowPath(colProductsX + nodeWidth, mid.y, mid.h, colIncomeX, right.y, right.h)}
            fill={p.accent}
            fillOpacity={0.22}
            stroke={p.accent}
            strokeOpacity={0.35}
            strokeWidth={0.5}
          />
        )
      })}

      {stL && (
        <g>
          <path
            d={`M ${colIncomeX - 60} ${stL.y + stL.h / 2} L ${colIncomeX} ${stL.y + stL.h / 2}`}
            stroke="var(--ink)"
            strokeWidth={1.5}
            strokeDasharray="3 4"
            fill="none"
          />
          <text
            x={colIncomeX - 64}
            y={stL.y + stL.h / 2 + 4}
            textAnchor="end"
            className="font-hand"
            fontSize={14}
            fill="var(--muted)"
          >
            automatic →
          </text>
        </g>
      )}

      <text
        x={(colSalaryX + colProductsX) / 2 + 30}
        y={H - 12}
        textAnchor="middle"
        className="font-hand"
        fontSize={16}
        fill="var(--muted)"
      >
        {summary.yearsToRetire} years of contributing ↓
      </text>
      <text
        x={(colProductsX + colIncomeX) / 2}
        y={H - 12}
        textAnchor="middle"
        className="font-hand"
        fontSize={16}
        fill="var(--muted)"
      >
        + compound growth → big pot → monthly draw
      </text>
    </svg>
  )
}
