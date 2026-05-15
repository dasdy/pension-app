import ReactECharts from 'echarts-for-react'
import type { EChartsOption } from 'echarts'

interface EChartProps {
  option: EChartsOption
  height?: number | string
  ariaLabel?: string
}

export function EChart({ option, height = 340, ariaLabel }: EChartProps) {
  return (
    <ReactECharts
      option={option}
      style={{ height, width: '100%' }}
      opts={{ renderer: 'svg' }}
      notMerge={false}
      lazyUpdate
      aria-label={ariaLabel}
    />
  )
}
