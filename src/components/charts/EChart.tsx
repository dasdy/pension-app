import { memo } from 'react'
import ReactEChartsCore from 'echarts-for-react/esm/core'
import type { EChartsOption } from 'echarts'
import echarts from '../../lib/echartsCore'
import { chartTheme } from './chartOptions/_shared'

interface EChartProps {
  option: EChartsOption
  height?: number | string
  ariaLabel?: string
}

// Memoized: with callers passing a `useMemo`'d `option`, an unrelated parent re-render (e.g. an
// async Monte Carlo result landing) no longer re-renders or re-diffs charts whose option is unchanged.
function EChartInner({ option, height = 340, ariaLabel }: EChartProps) {
  const chart = (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      theme={chartTheme}
      style={{ height, width: '100%' }}
      opts={{ renderer: 'svg' }}
      notMerge={false}
      lazyUpdate
      aria-hidden={ariaLabel ? true : undefined}
    />
  )

  if (!ariaLabel) return chart

  return (
    <figure aria-label={ariaLabel} style={{ margin: 0 }}>
      {chart}
    </figure>
  )
}

export const EChart = memo(EChartInner)
