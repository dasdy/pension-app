import { memo, useMemo } from 'react'
import ReactEChartsCore from 'echarts-for-react/esm/core'
import type { EChartsOption } from 'echarts'
import echarts from '../../lib/echartsCore'
import { chartTheme } from './chartOptions/_shared'
import { chartThemeDark, recolorForDark } from './chartOptions/darkTheme'
import { useResolvedTheme } from '../../hooks/useTheme'

interface EChartProps {
  option: EChartsOption
  height?: number | string
  ariaLabel?: string
}

// Memoized: with callers passing a `useMemo`'d `option`, an unrelated parent re-render (e.g. an
// async Monte Carlo result landing) no longer re-renders or re-diffs charts whose option is unchanged.
function EChartInner({ option, height = 340, ariaLabel }: EChartProps) {
  const dark = useResolvedTheme() === 'dark'
  // Builders bake the light ink colours in; dark mode swaps them here, in one place.
  const themed = useMemo(() => (dark ? recolorForDark(option) : option), [dark, option])
  const chart = (
    <ReactEChartsCore
      // A theme change re-creates the chart (ECharts applies a theme only at init).
      key={dark ? 'dark' : 'light'}
      echarts={echarts}
      option={themed}
      theme={dark ? chartThemeDark : chartTheme}
      style={{ height, width: '100%' }}
      opts={{ renderer: 'svg' }}
      notMerge={false}
      lazyUpdate
      aria-hidden={ariaLabel ? true : undefined}
    />
  )

  if (!ariaLabel) return chart

  return (
    <figure aria-label={ariaLabel} className="figure-flush">
      {chart}
    </figure>
  )
}

export const EChart = memo(EChartInner)
