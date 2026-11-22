import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import type { AppState, Summary } from '../../lib/types'

const W = 1080
const H = 200
const PAD = { left: 60, right: 60, top: 50 }

export const LifeRoadmap = memo(function LifeRoadmap({
  state,
  summary,
}: {
  state: AppState
  summary: Summary
}) {
  const { t } = useTranslation(['common', 'charts'])
  const country = getCountry(state.countryId)
  const currency = country.currency
  const trackY = PAD.top + 10
  const xMin = state.currentAge
  const xMax = state.lifeExp

  const xScale = (a: number) => PAD.left + ((a - xMin) / (xMax - xMin)) * (W - PAD.left - PAD.right)
  const accumW = xScale(state.retireAge) - xScale(xMin)
  const drawW = xScale(xMax) - xScale(state.retireAge)

  const portfolioStr = fmt.moneyShort(
    state.realMode ? summary.portfolioReal : summary.portfolioNom,
    currency,
  )
  const milestones: { age: number; label: string; sub: string; colorIx: number }[] = [
    {
      age: state.currentAge,
      label: t('charts:roadmap.today'),
      sub: t('charts:roadmap.age', { age: state.currentAge }),
      colorIx: 0,
    },
    {
      age: state.retireAge,
      label: t('charts:roadmap.retirement'),
      sub: t('charts:roadmap.saved', { amount: portfolioStr }),
      colorIx: 1,
    },
    {
      age: state.lifeExp,
      label: t('charts:roadmap.lifeExp'),
      sub: t('charts:roadmap.age', { age: state.lifeExp }),
      colorIx: 2,
    },
  ]

  const pickedSeries = calc.pick(state, summary).series
  const accumPts = pickedSeries.filter(
    (pt) => pt.phase === 'accumulation' && pt.annualInvested != null,
  )
  const firstInvest = accumPts[0]?.annualInvested ?? 0
  const lastInvest = accumPts.length ? accumPts[accumPts.length - 1].annualInvested! : 0
  let investCaption =
    accumPts.length === 0
      ? '—'
      : t('charts:roadmap.investFlat', { amount: fmt.moneyShort(firstInvest, currency) })
  if (
    accumPts.length > 0 &&
    state.scaleContributionsWithInflation &&
    Math.abs(lastInvest - firstInvest) > 100
  ) {
    investCaption = t('charts:roadmap.investPath', {
      first: fmt.moneyShort(firstInvest, currency),
      last: fmt.moneyShort(lastInvest, currency),
    })
  }
  const annualDraw = calc.plannedGrossDrawMonthly(state, summary) * 12

  const decadeTicks: number[] = []
  for (let a = Math.ceil(xMin / 10) * 10; a <= xMax; a += 10) {
    if (a === state.retireAge || a === state.currentAge || a === state.lifeExp) continue
    decadeTicks.push(a)
  }

  return (
    <figure
      aria-label={t('charts:roadmap.aria', {
        current: state.currentAge,
        lifeExp: state.lifeExp,
        retire: state.retireAge,
        portfolio: portfolioStr,
      })}
      style={{ margin: 0 }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        aria-hidden="true"
        style={{ display: 'block', minHeight: 180 }}
      >
        <title>
          {t('charts:roadmap.svgTitle', {
            current: state.currentAge,
            lifeExp: state.lifeExp,
            retire: state.retireAge,
          })}
        </title>
        <rect
          x={xScale(xMin)}
          y={trackY}
          width={accumW}
          height={42}
          rx={21}
          fill="rgba(107,142,78,0.10)"
          stroke="var(--sage)"
          strokeOpacity={0.4}
        />
        <rect
          x={xScale(state.retireAge)}
          y={trackY}
          width={drawW}
          height={42}
          rx={21}
          fill="rgba(200,85,61,0.09)"
          stroke="var(--terracotta)"
          strokeOpacity={0.45}
        />

        <text
          x={xScale(xMin) + accumW / 2}
          y={trackY + 27}
          textAnchor="middle"
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight={500}
          fontSize={13}
          fill="var(--sage)"
        >
          {t('charts:roadmap.accumulating', { count: summary.yearsToRetire })}
        </text>
        <text
          x={xScale(state.retireAge) + drawW / 2}
          y={trackY + 27}
          textAnchor="middle"
          fontFamily="Inter, system-ui, sans-serif"
          fontWeight={500}
          fontSize={13}
          fill="var(--terracotta)"
        >
          {t('charts:roadmap.drawingDown', { count: summary.yearsInRetirement })}
        </text>

        <text
          x={xScale(xMin) + accumW / 2}
          y={trackY - 12}
          textAnchor="middle"
          className="font-hand"
          fontSize={12.5}
          fill="var(--ink-2)"
        >
          {t('charts:roadmap.puttingIn', { amount: investCaption })}
        </text>
        <text
          x={xScale(state.retireAge) + drawW / 2}
          y={trackY - 12}
          textAnchor="middle"
          className="font-hand"
          fontSize={12.5}
          fill="var(--ink-2)"
        >
          {t('charts:roadmap.takingOut', { amount: fmt.moneyShort(annualDraw, currency) })}
        </text>

        {decadeTicks.map((a) => {
          const xx = xScale(a)
          return (
            <g key={a}>
              <line x1={xx} y1={trackY + 42} x2={xx} y2={trackY + 48} stroke="var(--hair-2)" />
              <text
                x={xx}
                y={trackY + 62}
                textAnchor="middle"
                fontFamily="JetBrains Mono, monospace"
                fontSize={10}
                fill="var(--muted)"
              >
                {a}
              </text>
            </g>
          )
        })}

        {milestones.map((m, i) => {
          const xx = xScale(m.age)
          const isRetire = i === 1
          const color =
            m.colorIx === 0 ? 'var(--ink)' : m.colorIx === 1 ? 'var(--terracotta)' : 'var(--muted)'
          const labelY = trackY + 80
          const labelAnchor = i === 0 ? 'start' : i === 2 ? 'end' : 'middle'
          const dx = i === 0 ? -4 : i === 2 ? 4 : 0
          return (
            <g key={m.age}>
              <line
                x1={xx}
                y1={trackY - 4}
                x2={xx}
                y2={trackY + 48}
                stroke={color}
                strokeWidth={isRetire ? 2 : 1.5}
              />
              <circle
                cx={xx}
                cy={trackY + 21}
                r={6}
                fill={color}
                stroke="var(--paper)"
                strokeWidth={2}
              />
              <text
                x={xx + dx}
                y={labelY}
                textAnchor={labelAnchor}
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight={600}
                fontSize={13}
                fill={color}
              >
                {m.label}
              </text>
              <text
                x={xx + dx}
                y={labelY + 15}
                textAnchor={labelAnchor}
                fontFamily="JetBrains Mono, monospace"
                fontSize={11}
                fill="var(--muted)"
              >
                {m.sub}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
})
