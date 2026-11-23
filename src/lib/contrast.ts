/**
 * WCAG 2.x contrast helpers for picking text colours on product accent colours.
 *
 * Product accents (`ProductDef.accent`) are fill colours, and several fail AA as text or under
 * white text. `--sage` is 3.8:1 with white and `--amber` is 2.3:1. These helpers derive text-safe
 * variants at render time, so country files keep one accent per product.
 */

/** WCAG AA threshold for normal-size text. */
export const AA_TEXT = 4.5

const PAPER = '#ffffff'
const INK = '#1f1d1a'

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex([r, g, b]: [number, number, number]): string {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two `#rrggbb` colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Mix `hex` toward black by `amount` (0–1). */
export function darken(hex: string, amount: number): string {
  const [r, g, b] = rgb(hex)
  const k = 1 - amount
  return toHex([r * k, g * k, b * k])
}

/** Darken `hex` in 5% steps until `isText` accepts it. */
function darkenUntil(hex: string, isText: (c: string) => boolean): string {
  for (let step = 0; step <= 20; step++) {
    const c = darken(hex, step * 0.05)
    if (isText(c)) return c
  }
  return INK
}

/**
 * Background and text colour for a header filled with a product accent (the compare-card header).
 * The accent stays as it is when white text passes. If it doesn't, dark ink text is used when that
 * passes (amber), and failing both, the fill is darkened until white text passes (terracotta, sage).
 */
export function accentHeader(accent: string): { background: string; color: string } {
  if (contrastRatio(PAPER, accent) >= AA_TEXT) return { background: accent, color: PAPER }
  if (contrastRatio(INK, accent) >= AA_TEXT) return { background: accent, color: INK }
  return {
    background: darkenUntil(accent, (c) => contrastRatio(PAPER, c) >= AA_TEXT),
    color: PAPER,
  }
}

/** Mix `hex` toward white by `amount` (0–1). */
export function lighten(hex: string, amount: number): string {
  const [r, g, b] = rgb(hex)
  return toHex([r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount])
}

/**
 * The accent as text on `bg` (default white) at AA: darkened on a light surface, lightened on a
 * dark one (the dark theme's paper).
 */
export function accentInk(accent: string, bg: string = PAPER): string {
  const passes = (c: string) => contrastRatio(c, bg) >= AA_TEXT
  if (luminance(bg) >= 0.18) return darkenUntil(accent, passes)
  for (let step = 0; step <= 20; step++) {
    const c = lighten(accent, step * 0.05)
    if (passes(c)) return c
  }
  return PAPER
}
