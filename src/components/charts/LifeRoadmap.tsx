import { memo } from 'react'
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
    { age: state.currentAge, label: 'today', sub: `age ${state.currentAge}`, colorIx: 0 },
    { age: state.retireAge, label: 'retirement', sub: `${portfolioStr} saved`, colorIx: 1 },
    { age: state.lifeExp, label: 'life expectancy', sub: `age ${state.lifeExp}`, colorIx: 2 },
  ]

  const pickedSeries = calc.pick(state, summary).series
  const accumPts = pickedSeries.filter(
    (pt) => pt.phase === 'accumulation' && pt.annualInvested != null,
  )
  const firstInvest = accumPts[0]?.annualInvested ?? 0
  const lastInvest = accumPts.length ? accumPts[accumPts.length - 1].annualInvested! : 0
  let investCaption = accumPts.length === 0 ? '—' : `~${fmt.moneyShort(firstInvest, currency)}/yr`
  if (
    accumPts.length > 0 &&
    state.scaleContributionsWithInflation &&
    Math.abs(lastInvest - firstInvest) > 100
  ) {
    investCaption = `${fmt.moneyShort(firstInvest, currency)}→${fmt.moneyShort(lastInvest, currency)}/yr (inflation path)`
  }
  const annualDraw = calc.plannedGrossDrawMonthly(state, summary) * 12

  const decadeTicks: number[] = []
  for (let a = Math.ceil(xMin / 10) * 10; a <= xMax; a += 10) {
    if (a === state.retireAge || a === state.currentAge || a === state.lifeExp) continue
    decadeTicks.push(a)
  }

  return (
    <figure
      aria-label={`Life roadmap from age ${state.currentAge} to ${state.lifeExp}: accumulating until retirement at ${state.retireAge}, then drawdown. Portfolio at retirement: ${portfolioStr}.`}
      style={{ margin: 0 }}
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        aria-hidden="true"
        style={{ display: 'block', minHeight: 180 }}
      >
        <title>
          {`Life roadmap: ages ${state.currentAge}–${state.lifeExp}, retire at ${state.retireAge}`}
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
          {'↗'} Accumulating · {summary.yearsToRetire} years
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
          {'↘'} Drawing down · {summary.yearsInRetirement} years
        </text>

        <text
          x={xScale(xMin) + accumW / 2}
          y={trackY - 12}
          textAnchor="middle"
          className="font-hand"
          fontSize={17}
          fill="var(--ink-2)"
        >
          putting in {investCaption}
        </text>
        <text
          x={xScale(state.retireAge) + drawW / 2}
          y={trackY - 12}
          textAnchor="middle"
          className="font-hand"
          fontSize={17}
          fill="var(--ink-2)"
        >
          taking out ~{fmt.moneyShort(annualDraw, currency)}/yr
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
