/**
 * The one layout breakpoint. At or below this viewport width `App` renders the mobile shell
 * (`useIsMobile`); above it, the desktop frame. CSS can't import this, so global.css and
 * mobile.css repeat it as `max-width: 900px` / `min-width: 901px`, and `breakpoints.test.ts`
 * fails on any other media width.
 */
export const MOBILE_MAX_PX = 900

/**
 * The media query `useIsMobile` matches. `screen` only: a printed page is about 794px wide, and
 * without it printing would swap in the mobile shell (a fixed sheet over a scrolling canvas),
 * which prints one page. Paper always gets the desktop layout and its `@media print` rules.
 */
export const MOBILE_QUERY = `screen and (max-width: ${MOBILE_MAX_PX}px)`
