/**
 * Single source of truth for the mobile canvas sections.
 *
 * `MobileCanvas` renders one `MobileSection` divider per entry (its heading is
 * `common:mobile.sections.<id>.full`, its scroll anchor `domId(id)`), and
 * `MobileSectionNav` renders one scrollspy chip per entry (labelled
 * `common:mobile.sections.<id>.label`). Keep the two in sync by driving both
 * from this list.
 */
export const MOBILE_SECTIONS = [
  'enough',
  'where',
  'grows',
  'markets',
  'income',
  'benefits',
  'years',
] as const

export type MobileSectionId = (typeof MOBILE_SECTIONS)[number]

/** DOM id of a section's scroll anchor, shared by the divider and the nav. */
export function sectionDomId(id: MobileSectionId): string {
  return `m-sec-${id}`
}
