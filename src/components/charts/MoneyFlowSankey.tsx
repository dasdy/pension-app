import { memo } from 'react'
import { fmt } from '../../lib/format'
import { computeSankeyLayout, flowPath, H, W } from '../../lib/sankeyLayout'
import type { AppState, Summary } from '../../lib/types'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { productShortName } from '../../i18n/countryText'

export const MoneyFlowSankey = memo(function MoneyFlowSankey({
  state,
  summary,
}: {
  state: AppState
  summary: Summary
}) {
  const { t } = useTranslation()
  const layout = computeSankeyLayout(state, summary)
  const {
    currency,
    colSalaryX,
    colProductsX,
    colIncomeX,
    nodeWidth,
    totalOwnContrib,
    totalBonus,
    salaryNodeY,
    salaryNodeH,
    stateBonusNodeY,
    stateBonusNodeH,
    products,
    incomeNodes,
    stateNode,
    leftMidFlows,
    midRightFlows,
  } = layout

  return (
    <figure
      aria-label={`Money flow from gross salary through investment products to retirement income in ${currency.symbol}.`}
      style={{ margin: 0 }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        aria-hidden="true"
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

        {products.map((p) => {
          const labelX = colProductsX + nodeWidth + 8
          return (
            <g key={p.key}>
              <rect
                x={colProductsX}
                y={p.y}
                width={nodeWidth}
                height={p.h}
                fill={p.accent}
                rx={2}
              />
              <text
                x={labelX}
                y={p.y + 14}
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight={600}
                fontSize={12}
                fill={p.accent}
              >
                {productShortName(t, p)}
              </text>
              <text
                x={labelX}
                y={p.y + 28}
                fontFamily="JetBrains Mono, monospace"
                fontSize={11}
                fill="var(--muted)"
              >
                {fmt.money(p.inflow, currency)}/mo in
              </text>
              {p.h > 50 && (
                <text
                  x={labelX}
                  y={p.y + p.h - 6}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize={10}
                  fill="var(--muted)"
                >
                  → {fmt.moneyShort(p.fv, currency)}
                </text>
              )}
            </g>
          )
        })}

        {incomeNodes.map((n) => {
          const labelX = colIncomeX + nodeWidth + 8
          return (
            <g key={n.key}>
              <rect x={colIncomeX} y={n.y} width={nodeWidth} height={n.h} fill={n.color} rx={2} />
              <text
                x={labelX}
                y={n.y + 14}
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight={600}
                fontSize={12}
                fill={n.color}
              >
                {tMsg(t, n.label)}
              </text>
              <text
                x={labelX}
                y={n.y + 28}
                fontFamily="JetBrains Mono, monospace"
                fontSize={11}
                fill="var(--muted)"
              >
                {fmt.money(n.value, currency)}/mo
              </text>
            </g>
          )
        })}

        <g>
          {leftMidFlows.map((f) => {
            const isBonus = f.variant === 'bonus'
            return (
              <path
                key={`${f.key}-${f.variant}`}
                d={flowPath(f.x1, f.y1, f.h1, f.x2, f.y2, f.h2)}
                fill={isBonus ? 'var(--sage)' : f.accent}
                fillOpacity={isBonus ? 0.28 : 0.22}
                stroke={isBonus ? 'var(--sage)' : f.accent}
                strokeOpacity={isBonus ? 0.4 : 0.35}
                strokeWidth={0.5}
              />
            )
          })}
        </g>

        {midRightFlows.map((f) => (
          <path
            key={`flow-mr-${f.key}`}
            d={flowPath(f.x1, f.y1, f.h1, f.x2, f.y2, f.h2)}
            fill={f.accent}
            fillOpacity={0.22}
            stroke={f.accent}
            strokeOpacity={0.35}
            strokeWidth={0.5}
          />
        ))}

        {stateNode && (
          <g>
            <path
              d={`M ${colIncomeX - 60} ${stateNode.y + stateNode.h / 2} L ${colIncomeX} ${stateNode.y + stateNode.h / 2}`}
              stroke="var(--ink)"
              strokeWidth={1.5}
              strokeDasharray="3 4"
              fill="none"
            />
            <text
              x={colIncomeX - 64}
              y={stateNode.y + stateNode.h / 2 + 4}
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
    </figure>
  )
})
