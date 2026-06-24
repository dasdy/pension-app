import ReactEChartsCore from 'echarts-for-react/esm/core'
import type { EChartsOption } from 'echarts'
import echarts from '../../lib/echartsCore'

interface EChartProps {
  option: EChartsOption
  height?: number | string
  ariaLabel?: string
}

export function EChart({ option, height = 340, ariaLabel }: EChartProps) {
  return (
    <ReactEChartsCore
      echarts={echarts}
      option={option}
      style={{ height, width: '100%' }}
      opts={{ renderer: 'svg' }}
      notMerge={false}
      lazyUpdate
      role="img"
      aria-label={ariaLabel}
    />
  )
}
