import { chartColors, chartTheme } from './_shared'

/**
 * Dark-theme chart colours. ECharts can't read `var(--…)`, so these mirror the
 * `[data-theme='dark']` block of `src/styles/tokens.css`; keep the two in sync. Accent fills are
 * the same in both themes; only ink, rules and the text-safe accent inks change.
 */
export const chartColorsDark = {
  ink: '#ede8df',
  ink2: '#cdc6ba',
  muted: '#a49d92',
  hair: '#38332d',
  hair2: '#4b453d',
  paper: '#221f1b',
  terracottaInk: '#ee9a84',
  amberInk: '#e2bd6a',
} as const

/** Light value → dark value, for every theme-dependent colour a builder can bake into an option. */
const SWAPS: [RegExp, string][] = (
  [
    [chartColors.ink, chartColorsDark.ink],
    [chartColors.muted, chartColorsDark.muted],
    [chartColors.hair, chartColorsDark.hair],
    [chartColors.terracottaInk, chartColorsDark.terracottaInk],
    [chartColors.amberInk, chartColorsDark.amberInk],
  ] as const
).map(([from, to]) => [new RegExp(from, 'gi'), to])

function swap(s: string): string {
  let out = s
  for (const [re, to] of SWAPS) out = out.replace(re, to)
  return out
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== 'object') return false
  const proto = Object.getPrototypeOf(v) as unknown
  return proto === Object.prototype || proto === null
}

/**
 * The option with its light ink/rule colours swapped for the dark ones: string values (including
 * tooltip HTML) are rewritten, and functions (formatters) are wrapped so what they return is too.
 * Builders stay theme-unaware; `EChart.tsx` applies this once, in dark mode only.
 */
export function recolorForDark<T>(value: T): T {
  if (typeof value === 'string') return swap(value) as T
  if (typeof value === 'function') {
    const fn = value as (...args: unknown[]) => unknown
    return ((...args: unknown[]) => recolorForDark(fn(...args))) as T
  }
  if (Array.isArray(value)) return value.map((v) => recolorForDark(v as unknown)) as T
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value)) out[k] = recolorForDark(v)
    return out as T
  }
  return value
}

const axis = {
  axisLine: { lineStyle: { color: chartColorsDark.muted } },
  axisTick: { lineStyle: { color: chartColorsDark.muted } },
  axisLabel: { color: chartColorsDark.muted },
  splitLine: { lineStyle: { color: [chartColorsDark.hair] } },
  nameTextStyle: { color: chartColorsDark.muted },
}

/** `chartTheme` for the dark token set: light text, charcoal tooltip, dim rules. */
export const chartThemeDark = {
  ...chartTheme,
  backgroundColor: 'transparent',
  textStyle: { ...chartTheme.textStyle, color: chartColorsDark.ink2 },
  legend: {
    ...chartTheme.legend,
    textStyle: { ...chartTheme.legend.textStyle, color: chartColorsDark.ink },
    inactiveColor: chartColorsDark.hair2,
  },
  categoryAxis: axis,
  valueAxis: axis,
  logAxis: axis,
  timeAxis: axis,
  tooltip: {
    backgroundColor: chartColorsDark.paper,
    borderColor: chartColorsDark.hair2,
    textStyle: { color: chartColorsDark.ink },
  },
}
