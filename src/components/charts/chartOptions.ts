import type { EChartsOption } from 'echarts'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { cumulativeInflationFactor } from '../../lib/inflation'
import { fmt } from '../../lib/format'
import type { McBand } from '../../lib/monteCarlo'
import type { AppState, PickedSummary, ProductKey, Summary } from '../../lib/types'

const font = 'JetBrains Mono, monospace'

/** X ticks + centered axis name + bottom legend need more than default grid padding */
const GRID_BOTTOM_LEGEND = 92

const xAxisAge = {
  name: 'Age',
  nameLocation: 'middle' as const,
  nameGap: 32,
  nameTextStyle: { fontFamily: font, fontSize: 11 },
  axisLabel: { fontFamily: font, fontSize: 10 },
}

export function stackedPortfolioOption(
  state: AppState,
  picked: PickedSummary,
): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const retire = state.retireAge
  const seriesPts = picked.series
  const agesAxis = seriesPts.map((pt) => pt.age)
  const productSeries = country.products.map((p) => {
    const data = seriesPts.map((pt) => pt.balances[p.key] ?? 0)
    return {
      name: p.shortName,
      type: 'line' as const,
      stack: 'total',
      areaStyle: { opacity: 0.75 },
      lineStyle: { width: 0.5 },
      showSymbol: false,
      color: p.accent,
      data,
      yAxisIndex: 0,
    }
  })

  const investAvgMo = seriesPts.map((pt) =>
    pt.phase === 'accumulation' && pt.annualInvested != null ? pt.annualInvested / 12 : null,
  )
  const salaryMo = seriesPts.map((pt) =>
    pt.phase === 'accumulation' && pt.salaryGrossMonthly != null ? pt.salaryGrossMonthly : null,
  )

  return {
    grid: { left: 56, right: 52, top: 20, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const items = Array.isArray(params) ? params : params ? [params] : []
        return items
          .filter((p) => p.value != null && p.value !== '' && Number.isFinite(Number(p.value)))
          .map((p) => {
            const isMo = p.seriesName === 'Invested (avg/mo)' || p.seriesName === 'Gross salary'
            const suffix = isMo ? '/mo' : ''
            const marker = typeof p.marker === 'string' ? p.marker : ''
            return `${marker}${p.seriesName}: ${fmt.moneyShort(Number(p.value), currency)}${suffix}`
          })
          .join('<br/>')
      },
    },
    legend: { bottom: 8, type: 'scroll', left: 'center' },
    xAxis: {
      type: 'category',
      data: agesAxis,
      boundaryGap: false,
      ...xAxisAge,
    },
    yAxis: [
      {
        type: 'value',
        axisLabel: {
          fontFamily: font,
          fontSize: 10,
          formatter: (v: number) => fmt.numberShort(v),
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#e8e3da' } },
      },
      {
        type: 'value',
        position: 'right',
        axisLabel: {
          fontFamily: font,
          fontSize: 10,
          formatter: (v: number) => fmt.numberShort(v),
        },
        splitLine: { show: false },
        name: `${currency.symbol}/mo`,
        nameTextStyle: { fontFamily: font, fontSize: 10 },
        nameGap: 40,
      },
    ],
    series: [
      ...productSeries,
      {
        name: 'Invested (avg/mo)',
        type: 'line',
        yAxisIndex: 1,
        showSymbol: false,
        lineStyle: { width: 2, type: 'dashed' as const },
        color: '#8b6914',
        data: investAvgMo,
        z: 10,
      },
      {
        name: 'Gross salary',
        type: 'line',
        yAxisIndex: 1,
        showSymbol: false,
        lineStyle: { width: 1.8 },
        color: '#4a6b8a',
        data: salaryMo,
        z: 10,
      },
      {
        type: 'line',
        yAxisIndex: 0,
        tooltip: { show: false },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#c8553d', type: 'dashed' },
          data: [{ xAxis: retire, label: { formatter: 'retirement', color: '#c8553d' } }],
        },
        data: [],
      },
    ],
  }
}

function getContribTrack(state: AppState) {
  const country = getCountry(state.countryId)
  let cumNominal = 0
  const out: { age: number; cum: number }[] = []
  /** In real mode, freeze displayed cumulative contributions after retirement (no new flows). */
  let realCumAtRetire: number | null = null

  for (let y = 0; y <= state.lifeExp - state.currentAge; y++) {
    const age = state.currentAge + y
    let cum =
      cumNominal / (state.realMode ? cumulativeInflationFactor(state, country, y) : 1)
    if (age === state.retireAge && state.realMode) realCumAtRetire = cum
    if (age > state.retireAge && state.realMode && realCumAtRetire != null) {
      cum = realCumAtRetire
    }
    out.push({ age, cum })
    if (age < state.retireAge) {
      cumNominal += calc.annualInvestedForYear(state, y)
    }
  }
  return out
}

export function compoundWedgeOption(state: AppState, picked: PickedSummary): EChartsOption {
  const currency = getCountry(state.countryId).currency
  const contrib = getContribTrack(state)
  const series = picked.series
  const contribByAge = new Map(contrib.map((c) => [c.age, c.cum]))
  const agesAxis = series.map((pt) => pt.age)
  // Same as stackedPortfolioOption: `stack` on a `value` x-axis does not accumulate layers —
  // series overlap, so the wedge looks wrong while tooltips still show correct y-values.
  const contribY = series.map((s) => contribByAge.get(s.age) ?? 0)
  const totalY = series.map((s) => s.total)
  const growthY = series.map((s, i) => {
    const c = contribY[i] ?? 0
    return Math.max(0, s.total - c)
  })

  return {
    grid: { left: 56, right: 16, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: { trigger: 'axis', valueFormatter: (v) => fmt.moneyShort(Number(v), currency) },
    legend: { data: ['Contributions', 'Growth', 'Total'], bottom: 8, left: 'center' },
    xAxis: {
      type: 'category',
      data: agesAxis,
      boundaryGap: false,
      ...xAxisAge,
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        fontFamily: font,
        fontSize: 10,
        formatter: (v: number) => fmt.numberShort(v),
      },
    },
    series: [
      {
        name: 'Contributions',
        type: 'line',
        stack: 'wedge',
        areaStyle: { color: '#c8553d', opacity: 0.7 },
        showSymbol: false,
        data: contribY,
      },
      {
        name: 'Growth',
        type: 'line',
        stack: 'wedge',
        areaStyle: { color: '#6b8e4e', opacity: 0.6 },
        showSymbol: false,
        data: growthY,
      },
      {
        name: 'Total',
        type: 'line',
        showSymbol: false,
        lineStyle: { color: '#1f1d1a', width: 1.2 },
        data: totalY,
      },
      {
        type: 'line',
        tooltip: { show: false },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: '#c8553d', type: 'dashed' },
          data: [
            {
              xAxis: state.retireAge,
              label: { formatter: 'retirement', color: '#c8553d', fontFamily: font, fontSize: 11 },
            },
          ],
        },
        data: [],
      },
    ],
  }
}

export function monteCarloOption(
  state: AppState,
  bands: McBand[],
  summary: Summary,
): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const ages = bands.map((b) => b.age)
  const determ = summary.series
    .filter((s) => s.age <= state.retireAge)
    .map((pt) => [
      pt.age,
      state.realMode
        ? pt.total / cumulativeInflationFactor(state, country, pt.age - state.currentAge)
        : pt.total,
    ])

  return {
    grid: { left: 56, right: 72, top: 24, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v) => fmt.moneyShort(Number(v), currency),
    },
    legend: {
      bottom: 8,
      left: 'center',
      data: ['P05–P95', 'P25–P75', 'Median', 'Deterministic'],
    },
    xAxis: { type: 'category', data: ages, ...xAxisAge },
    yAxis: {
      type: 'value',
      axisLabel: {
        fontFamily: font,
        fontSize: 10,
        formatter: (v: number) => fmt.numberShort(v),
      },
    },
    series: [
      {
        name: 'P05–P95',
        type: 'line',
        // Stack base = p05 so top of band is p95 (prototype polygon between p05 and p95).
        data: bands.map((b) => b.p05),
        lineStyle: { opacity: 0 },
        stack: 'band-outer',
        symbol: 'none',
        areaStyle: { opacity: 0 },
      },
      {
        name: 'P05–P95',
        type: 'line',
        data: bands.map((b) => b.p95 - b.p05),
        lineStyle: { opacity: 0 },
        stack: 'band-outer',
        symbol: 'none',
        areaStyle: { color: 'rgba(74,107,138,0.13)' },
        tooltip: { show: false },
      },
      {
        name: 'P25–P75',
        type: 'line',
        data: bands.map((b) => b.p25),
        lineStyle: { opacity: 0 },
        stack: 'band-inner',
        symbol: 'none',
        areaStyle: { opacity: 0 },
      },
      {
        name: 'P25–P75',
        type: 'line',
        data: bands.map((b) => b.p75 - b.p25),
        lineStyle: { opacity: 0 },
        stack: 'band-inner',
        symbol: 'none',
        areaStyle: { color: 'rgba(74,107,138,0.32)' },
        tooltip: { show: false },
      },
      {
        name: 'Median',
        type: 'line',
        data: bands.map((b) => b.p50),
        lineStyle: { color: '#4a6b8a', width: 2 },
        showSymbol: false,
      },
      {
        name: 'Deterministic',
        type: 'line',
        data: determ.map((d) => d[1]),
        lineStyle: { color: '#1f1d1a', type: 'dashed', width: 1 },
        showSymbol: false,
      },
    ],
  }
}

export function replacementGaugeOption(ratio: number): EChartsOption {
  const pct = Math.min(100, Math.max(0, ratio * 100))
  return {
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        splitNumber: 5,
        axisLine: {
          lineStyle: {
            width: 14,
            color: [
              [0.4, '#c14e26'],
              [0.65, '#d9a441'],
              [0.85, '#6b8e4e'],
              [1, '#4a6b8a'],
            ],
          },
        },
        pointer: { show: true, length: '55%', width: 6 },
        detail: {
          formatter: '{value}%',
          fontSize: 28,
          fontFamily: font,
          offsetCenter: [0, '20%'],
        },
        data: [{ value: Math.round(pct) }],
      },
    ],
  }
}

/**
 * Monthly net income vs the active country's rough single-person living-standard bands
 * (today's money). In nominal mode, thresholds are escalated by `inflation` to retirement.
 */
export function livingStandardGaugeOption(
  monthlyIncome: number,
  state: AppState,
  yearsToRetire: number,
): EChartsOption {
  const country = getCountry(state.countryId)
  const bands = country.livingStandardsMonthly
  const currency = country.currency
  const inflF = state.realMode ? 1 : cumulativeInflationFactor(state, country, yearsToRetire)
  const modestKc = inflF * bands.modest
  const middleKc = inflF * bands.middle
  const comfortableKc = inflF * bands.comfortable
  const ceilingKc = inflF * bands.ceiling

  const inc = Number.isFinite(monthlyIncome) ? Math.max(0, monthlyIncome) : 0
  const max = Math.max(ceilingKc, inc * 1.12, comfortableKc * 1.05)

  return {
    series: [
      {
        type: 'gauge',
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max,
        splitNumber: 5,
        axisLine: {
          lineStyle: {
            width: 14,
            color: [
              [modestKc / max, '#c14e26'],
              [middleKc / max, '#d9a441'],
              [comfortableKc / max, '#6b8e4e'],
              [1, '#4a6b8a'],
            ],
          },
        },
        pointer: { show: true, length: '55%', width: 6 },
        axisLabel: {
          fontFamily: font,
          fontSize: 9,
          distance: -46,
          formatter: (v: number) => {
            const n = Number(v)
            if (!Number.isFinite(n)) return ''
            if (n >= 1_000_000) return `${Math.round(n / 1e6)} M`
            if (n >= 1000) return `${Math.round(n / 1000)}k`
            return String(Math.round(n))
          },
        },
        detail: {
          fontSize: 22,
          fontFamily: font,
          offsetCenter: [0, '20%'],
          formatter: (val) => fmt.moneyShort(typeof val === 'number' ? val : Number(val), currency),
        },
        data: [{ value: Math.round(inc) }],
      },
    ],
  }
}

export function contributionsPieOption(state: AppState): EChartsOption {
  const country = getCountry(state.countryId)
  const symbol = country.currency.symbol
  const data = country.products
    .filter((p) => (state.products[p.key]?.monthly ?? 0) > 0)
    .map((p) => ({
      name: p.shortName,
      value: state.products[p.key].monthly,
      itemStyle: { color: p.accent },
    }))
  return {
    tooltip: { trigger: 'item', formatter: `{b}: {c} ${symbol}/mo ({d}%)` },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        label: { formatter: `{b}\n{c} ${symbol}` },
        data,
      },
    ],
  }
}

/** Projected retirement balance by product — values follow real/nominal from `picked` */
export function retirementFvPieOption(state: AppState, picked: PickedSummary): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const data = country.products
    .filter((p) => (picked.fvByProduct[p.key] ?? 0) > 0)
    .map((p) => ({
      name: p.shortName,
      value: picked.fvByProduct[p.key],
      itemStyle: { color: p.accent },
    }))
  return {
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { name?: string; value?: number; percent?: number }
        const name = p.name ?? ''
        const value = typeof p.value === 'number' ? p.value : 0
        const pct = typeof p.percent === 'number' ? p.percent : 0
        return `${name}: ${fmt.moneyShort(value, currency)} (${pct.toFixed(0)}%)`
      },
    },
    series: [
      {
        type: 'pie',
        radius: ['42%', '68%'],
        label: {
          formatter: (params: unknown) => {
            const p = params as { name?: string; value?: number | string | (string | number)[] }
            const name = p.name ?? ''
            const raw = Array.isArray(p.value) ? p.value[0] : p.value
            const value = typeof raw === 'number' ? raw : 0
            return `${name}\n${fmt.moneyShort(value, currency)}`
          },
        },
        data,
      },
    ],
  }
}

export function findBestProductKey(state: AppState, summary: Summary): ProductKey | null {
  let bestKey: ProductKey | null = null
  let bestRatio = 0
  for (const p of getCountry(state.countryId).products) {
    const m = state.products[p.key]?.monthly ?? 0
    if (m > 0) {
      const fv = summary.fvByProduct[p.key]
      const invested = m * 12 * summary.yearsToRetire
      const ratio = invested > 0 ? fv / invested : 0
      if (ratio > bestRatio) {
        bestRatio = ratio
        bestKey = p.key
      }
    }
  }
  return bestKey
}
