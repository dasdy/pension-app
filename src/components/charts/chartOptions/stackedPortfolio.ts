import type { EChartsOption } from 'echarts'
import { productShortName } from '../../../i18n/countryText'
import { getCountry } from '../../../lib/countries'
import { fmt } from '../../../lib/format'
import type { AppState, PickedSummary } from '../../../lib/types'
import { type ChartT, font, GRID_BOTTOM_LEGEND, xAxisAge, chartColors, FS_MIN } from './_shared'

export function stackedPortfolioOption(
  state: AppState,
  picked: PickedSummary,
  t: ChartT,
): EChartsOption {
  const country = getCountry(state.countryId)
  const currency = country.currency
  const seriesPts = picked.series
  const agesAxis = seriesPts.map((pt) => pt.age)
  /** Category x-axis: markLine `xAxis` is an index, not the age label. */
  const retireIdx = agesAxis.indexOf(state.retireAge)
  const productSeries = country.products.map((p) => {
    const data = seriesPts.map((pt) => pt.balances[p.key] ?? 0)
    return {
      name: productShortName(t, p),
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

  // Simulation marks retireAge as drawdown (no salary/contrib fields). Extend the last
  // accumulation values one tick so overlay lines meet the retirement mark line.
  let lastInvestMo: number | null = null
  let lastSalaryMo: number | null = null
  const investAvgMo: (number | null)[] = []
  const salaryMo: (number | null)[] = []
  for (const pt of seriesPts) {
    if (pt.phase === 'accumulation' && pt.annualInvested != null) {
      lastInvestMo = pt.annualInvested / 12
    }
    if (pt.phase === 'accumulation' && pt.salaryGrossMonthly != null) {
      lastSalaryMo = pt.salaryGrossMonthly
    }
    const extendToRetire = pt.age === state.retireAge
    investAvgMo.push(
      pt.phase === 'accumulation' && pt.annualInvested != null
        ? pt.annualInvested / 12
        : extendToRetire && lastInvestMo != null
          ? lastInvestMo
          : null,
    )
    salaryMo.push(
      pt.phase === 'accumulation' && pt.salaryGrossMonthly != null
        ? pt.salaryGrossMonthly
        : extendToRetire && lastSalaryMo != null
          ? lastSalaryMo
          : null,
    )
  }

  const axisNameStyle = { fontFamily: font, fontSize: FS_MIN, color: chartColors.muted }

  return {
    // Room above the plot for both axis names, and on the right for "60 k/mo" ticks.
    grid: { left: 56, right: 64, top: 36, bottom: GRID_BOTTOM_LEGEND },
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const items = Array.isArray(params) ? params : params ? [params] : []
        return items
          .filter((p) => p.value != null && p.value !== '' && Number.isFinite(Number(p.value)))
          .map((p) => {
            const isMo = p.seriesId === 'invested' || p.seriesId === 'salary'
            const money = fmt.moneyShort(Number(p.value), currency)
            const marker = typeof p.marker === 'string' ? p.marker : ''
            return `${marker}${p.seriesName}: ${isMo ? t('charts:shared.perMonth', { amount: money }) : money}`
          })
          .join('<br/>')
      },
    },
    legend: { bottom: 8, type: 'scroll', left: 'center' },
    xAxis: {
      type: 'category',
      data: agesAxis,
      boundaryGap: false,
      ...xAxisAge(t),
    },
    // Two scales on one plot (handoff 08 § dual axis): the salary line used to line up with
    // ~1.8M on the balance axis. Both axes are named, every right-hand tick says "/mo", and
    // `alignTicks` puts the right ticks on the left axis's gridlines so no tick floats between.
    yAxis: [
      {
        type: 'value',
        name: t('charts:axis.balance', { symbol: currency.symbol }),
        nameLocation: 'end',
        nameGap: 14,
        nameTextStyle: { ...axisNameStyle, align: 'left' },
        alignTicks: true,
        axisLabel: {
          fontFamily: font,
          fontSize: FS_MIN,
          formatter: (v: number) => fmt.numberShort(v, currency.locale),
        },
        splitLine: { lineStyle: { type: 'dashed', color: chartColors.hair } },
      },
      {
        type: 'value',
        position: 'right',
        name: t('charts:axis.monthly', { symbol: currency.symbol }),
        nameLocation: 'end',
        nameGap: 14,
        nameTextStyle: { ...axisNameStyle, align: 'right' },
        alignTicks: true,
        axisLabel: {
          fontFamily: font,
          fontSize: FS_MIN,
          formatter: (v: number) =>
            t('charts:shared.perMonth', { amount: fmt.numberShort(v, currency.locale) }),
        },
        splitLine: { show: false },
      },
    ],
    series: [
      ...productSeries,
      {
        id: 'invested',
        name: t('charts:series.invested'),
        type: 'line',
        yAxisIndex: 1,
        showSymbol: false,
        lineStyle: { width: 2, type: 'dashed' as const },
        color: chartColors.amberInk,
        data: investAvgMo,
        z: 10,
      },
      {
        id: 'salary',
        name: t('charts:series.grossSalary'),
        type: 'line',
        yAxisIndex: 1,
        showSymbol: false,
        lineStyle: { width: 1.5 },
        // Ink, not blue: blue is the first product's accent in most countries, so the salary
        // line and that product's area had identical legend swatches.
        color: chartColors.ink,
        data: salaryMo,
        z: 10,
      },
      ...(retireIdx >= 0
        ? [
            {
              type: 'line' as const,
              yAxisIndex: 0,
              tooltip: { show: false },
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { color: chartColors.terracotta, type: 'dashed' as const },
                data: [
                  {
                    xAxis: retireIdx,
                    label: {
                      formatter: t('charts:shared.retirement'),
                      color: chartColors.terracottaInk,
                    },
                  },
                ],
              },
              data: [],
            },
          ]
        : []),
    ],
  }
}
