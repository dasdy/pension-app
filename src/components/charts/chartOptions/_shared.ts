import type { TFunction } from 'i18next'

/** `t` for chart builders: typed against the `common` + `charts` catalogs. */
export type ChartT = TFunction<['common', 'charts']>

export const font = 'JetBrains Mono, monospace'

/** X ticks + centered axis name + bottom legend need more than default grid padding */
export const GRID_BOTTOM_LEGEND = 92

export function xAxisAge(t: ChartT) {
  return {
    name: t('charts:shared.age'),
    nameLocation: 'middle' as const,
    nameGap: 32,
    nameTextStyle: { fontFamily: font, fontSize: 11 },
    axisLabel: { fontFamily: font, fontSize: 10 },
  }
}

/** Money-basis label for chart copy: "today's €" / "future €". */
export function basisLabel(t: ChartT, realMode: boolean, symbol: string): string {
  return realMode
    ? t('charts:shared.basisToday', { symbol })
    : t('charts:shared.basisFuture', { symbol })
}

/** Readout money basis: "today's money" / "future €". */
export function moneyLabel(t: ChartT, realMode: boolean, symbol: string): string {
  return realMode ? t('charts:shared.moneyToday') : t('charts:shared.moneyFuture', { symbol })
}

/** Where a single deterministic figure sits within a simulated p25–p75 spread. */
export function quartilePosition(
  t: ChartT,
  value: number,
  band: { p25: number; p75: number },
): string {
  if (value < band.p25) return t('charts:shared.position.below')
  if (value > band.p75) return t('charts:shared.position.above')
  return t('charts:shared.position.inside')
}
