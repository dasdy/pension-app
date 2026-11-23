import { memo, useRef } from 'react'
import { accentInk } from '../../lib/contrast'
import { fmt } from '../../lib/format'
import { computeSankeyLayout, flowPath, H, SANKEY_MIN_W, W } from '../../lib/sankeyLayout'
import type { AppState, Summary } from '../../lib/types'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../../i18n/msg'
import { productShortName } from '../../i18n/countryText'
import { font, fontSans } from './chartOptions/_shared'
import { chartColorsDark } from './chartOptions/darkTheme'
import { useResolvedTheme } from '../../hooks/useTheme'
import { useElementWidth } from '../../hooks/useElementWidth'
import { MobileSankey } from '../mobile/MobileSankey'

/**
 * The money-flow Sankey sized to its card. The SVG is drawn 1:1 at the measured width (capped at
 * `W`), so its 12px labels never render smaller; a card narrower than `SANKEY_MIN_W` gets the
 * stacked mobile layout, which names its nodes in an HTML legend.
 */
export const MoneyFlowSankey = memo(function MoneyFlowSankey({
  state,
  summary,
}: {
  state: AppState
  summary: Summary
}) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useElementWidth(ref)
  return (
    <div ref={ref} className="sankey-fit">
      {width !== null && width < SANKEY_MIN_W ? (
        <div className="sankey-narrow" data-chart="money-flow-sankey-narrow">
          <MobileSankey appState={state} summary={summary} />
        </div>
      ) : (
        <WideSankey state={state} summary={summary} width={width ?? W} />
      )}
    </div>
  )
})

function WideSankey({
  state,
  summary,
  width,
}: {
  state: AppState
  summary: Summary
  width: number
}) {
  const { t } = useTranslation(['common', 'charts'])
  // Product-coloured labels: darkened on white, lightened on the dark theme's paper.
  const inkBg = useResolvedTheme() === 'dark' ? chartColorsDark.paper : undefined
  const layout = computeSankeyLayout(state, summary, width)
  const {
    currency,
    width: viewW,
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
      aria-label={t('charts:sankeyChart.aria', { symbol: currency.symbol })}
      data-chart="money-flow-sankey"
      className="sankey-figure"
    >
      <svg viewBox={`0 0 ${viewW} ${H}`} width="100%" aria-hidden="true">
        <title>{t('charts:sankeyChart.svgTitle')}</title>
        <text
          x={colSalaryX + nodeWidth / 2}
          y={22}
          textAnchor="middle"
          fontFamily={fontSans}
          fontWeight={600}
          fontSize={13}
          fill="var(--ink)"
        >
          {t('charts:sankeyChart.sources')}
        </text>
        <text
          x={colSalaryX + nodeWidth / 2}
          y={38}
          textAnchor="middle"
          fontFamily={fontSans}
          fontSize={12}
          fill="var(--muted)"
        >
          {t('charts:sankeyChart.sourcesSub')}
        </text>
        <text
          x={colProductsX + nodeWidth / 2}
          y={22}
          textAnchor="middle"
          fontFamily={fontSans}
          fontWeight={600}
          fontSize={13}
          fill="var(--ink)"
        >
          {t('charts:sankeyChart.products')}
        </text>
        <text
          x={colProductsX + nodeWidth / 2}
          y={38}
          textAnchor="middle"
          fontFamily={fontSans}
          fontSize={12}
          fill="var(--muted)"
        >
          {t('charts:sankeyChart.productsSub')}
        </text>
        <text
          x={colIncomeX + nodeWidth / 2}
          y={22}
          textAnchor="middle"
          fontFamily={fontSans}
          fontWeight={600}
          fontSize={13}
          fill="var(--ink)"
        >
          {t('charts:sankeyChart.income', { age: state.retireAge })}
        </text>
        <text
          x={colIncomeX + nodeWidth / 2}
          y={38}
          textAnchor="middle"
          fontFamily={fontSans}
          fontSize={12}
          fill="var(--muted)"
        >
          {state.realMode
            ? t('charts:sankeyChart.incomeSubReal', { symbol: currency.symbol })
            : t('charts:sankeyChart.incomeSubNominal', { symbol: currency.symbol })}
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
          fontFamily={fontSans}
          fontWeight={600}
          fontSize={13}
          fill="var(--ink)"
        >
          {t('charts:sankeyChart.salary')}
        </text>
        <text
          x={colSalaryX - 10}
          y={salaryNodeY + 32}
          textAnchor="end"
          fontFamily={font}
          fontSize={12}
          fill="var(--muted)"
        >
          {t('charts:sankeyChart.invested', { amount: fmt.money(totalOwnContrib, currency) })}
        </text>
        <text
          x={colSalaryX - 10}
          y={salaryNodeY + 48}
          textAnchor="end"
          className="chart-annotation"
          fontSize={12}
          fill="var(--muted)"
        >
          {t('charts:sankeyChart.ofGross', { amount: fmt.moneyShort(state.salary, currency) })}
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
              fontFamily={fontSans}
              fontWeight={600}
              fontSize={13}
              fill="var(--sage-ink)"
            >
              {t('charts:sankeyChart.stateBonus')}
            </text>
            <text
              x={colSalaryX - 10}
              y={stateBonusNodeY + 30}
              textAnchor="end"
              fontFamily={font}
              fontSize={12}
              fill="var(--muted)"
            >
              {t('charts:sankeyChart.bonus', { amount: fmt.money(totalBonus, currency) })}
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
                fontFamily={fontSans}
                fontWeight={600}
                fontSize={12}
                fill={accentInk(p.accent, inkBg)}
              >
                {productShortName(t, p)}
              </text>
              <text x={labelX} y={p.y + 28} fontFamily={font} fontSize={12} fill="var(--muted)">
                {t('charts:sankeyChart.inflow', { amount: fmt.money(p.inflow, currency) })}
              </text>
              {p.h > 50 && (
                <text
                  x={labelX}
                  y={p.y + p.h - 6}
                  fontFamily={font}
                  fontSize={12}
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
                fontFamily={fontSans}
                fontWeight={600}
                fontSize={12}
                fill={accentInk(n.color, inkBg)}
              >
                {tMsg(t, n.label)}
              </text>
              <text x={labelX} y={n.y + 28} fontFamily={font} fontSize={12} fill="var(--muted)">
                {t('charts:shared.perMonth', { amount: fmt.money(n.value, currency) })}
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
              className="chart-annotation"
              fontSize={12}
              fill="var(--muted)"
            >
              {t('charts:sankeyChart.automatic')}
            </text>
          </g>
        )}

        <text
          x={colProductsX - 8}
          y={H - 12}
          textAnchor="end"
          className="chart-annotation"
          fontSize={12}
          fill="var(--muted)"
        >
          {t('charts:sankeyChart.contributing', { count: summary.yearsToRetire })}
        </text>
        <text
          x={colProductsX + nodeWidth + 8}
          y={H - 12}
          textAnchor="start"
          className="chart-annotation"
          fontSize={12}
          fill="var(--muted)"
        >
          {t('charts:sankeyChart.growth')}
        </text>
      </svg>
    </figure>
  )
}
