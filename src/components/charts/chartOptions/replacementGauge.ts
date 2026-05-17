import type { EChartsOption } from 'echarts'
import { font } from './_shared'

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
