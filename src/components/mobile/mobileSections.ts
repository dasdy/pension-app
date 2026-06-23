/**
 * Single source of truth for the mobile canvas sections.
 *
 * `MobileCanvas` renders one `MobileSection` divider per entry (using `full` as
 * the visible heading and `domId(id)` as the scroll anchor), and
 * `MobileSectionNav` renders one scrollspy chip per entry (using `label`).
 * Keep the two in sync by driving both from this list.
 */
export interface MobileSectionDef {
  /** Stable id; the DOM anchor is `domId(id)`. */
  id: string
  /** Short label shown on the scrollspy chip. */
  label: string
  /** Full heading shown on the in-canvas section divider. */
  full: string
}

export const MOBILE_SECTIONS: readonly MobileSectionDef[] = [
  { id: 'enough', label: 'Enough?', full: 'Will it be enough?' },
  { id: 'where', label: 'Where it goes', full: 'Where it goes' },
  { id: 'grows', label: 'How it grows', full: 'How it grows' },
  { id: 'markets', label: 'Bad markets', full: 'If markets misbehave' },
  { id: 'income', label: 'Income & levers', full: 'Income & levers' },
  { id: 'benefits', label: 'Benefits & costs', full: 'Benefits & costs' },
  { id: 'years', label: 'Year by year', full: 'Year by year' },
] as const

/** DOM id of a section's scroll anchor, shared by the divider and the nav. */
export function sectionDomId(id: string): string {
  return `m-sec-${id}`
}
