export const font = 'JetBrains Mono, monospace'

/** X ticks + centered axis name + bottom legend need more than default grid padding */
export const GRID_BOTTOM_LEGEND = 92

export const xAxisAge = {
  name: 'Age',
  nameLocation: 'middle' as const,
  nameGap: 32,
  nameTextStyle: { fontFamily: font, fontSize: 11 },
  axisLabel: { fontFamily: font, fontSize: 10 },
}
