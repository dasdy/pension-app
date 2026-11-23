/**
 * The one layout breakpoint. At or below this viewport width `App` renders the mobile shell
 * (`useIsMobile`); above it, the desktop frame. CSS can't import this, so global.css and
 * mobile.css repeat it as `max-width: 900px` / `min-width: 901px`, and `breakpoints.test.ts`
 * fails on any other media width.
 */
export const MOBILE_MAX_PX = 900

/** The media query `useIsMobile` matches. */
export const MOBILE_QUERY = `(max-width: ${MOBILE_MAX_PX}px)`
