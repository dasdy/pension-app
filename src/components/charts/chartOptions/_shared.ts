import type { TFunction } from 'i18next'

/** `t` for chart builders: typed against the `common` + `charts` catalogs. */
export type ChartT = TFunction<['common', 'charts']>

/** Monospace face for figures and axis ticks (matches the `.num` class). */
export const font = 'JetBrains Mono, monospace'
/** UI face for SVG chart labels (matches `body` in global.css). */
export const fontSans = 'Inter, system-ui, sans-serif'

/**
 * Chart palette. ECharts paints to canvas/SVG attributes and can't resolve `var(--…)`, so the
 * values mirror `src/styles/tokens.css` here, in one place. Keep the two in sync. `*Ink` entries
 * are the text-safe (≥ 4.5:1 on paper) variants for labels; the plain hues are for fills/lines.
 */
export const chartColors = {
  ink: '#1f1d1a',
  muted: '#6b6762',
  hair: '#e8e3da',
  blue: '#4a6b8a',
  terracotta: '#c8553d',
  terracottaInk: '#9e3a26',
  sage: '#6b8e4e',
  amberInk: '#7a5a12',
  /** Monte Carlo p5–p95 / p25–p75 band fills and their tooltip swatches (blue at alpha). */
  bandOuter: 'rgba(74,107,138,0.13)',
  bandInner: 'rgba(74,107,138,0.32)',
  bandOuterSwatch: 'rgba(74,107,138,0.55)',
  bandInnerSwatch: 'rgba(74,107,138,0.85)',
  survivalArea: 'rgba(74,107,138,0.14)',
} as const

/** Minimum chart text size (px). The 12px floor applies to chart annotations too (typeFloor.test.ts). */
export const FS_MIN = 12

/** X ticks + centered axis name + bottom legend need more than default grid padding */
export const GRID_BOTTOM_LEGEND = 92

export function xAxisAge(t: ChartT) {
  return {
    name: t('charts:shared.age'),
    nameLocation: 'middle' as const,
    nameGap: 32,
    nameTextStyle: { fontFamily: font, fontSize: FS_MIN },
    axisLabel: { fontFamily: font, fontSize: FS_MIN },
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
