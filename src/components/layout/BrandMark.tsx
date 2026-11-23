/**
 * The app mark: a lifetime curve (saving up to a peak at retirement, then drawing down) over a
 * baseline, the same story the roadmap and portfolio charts tell. Drawn in `currentColor`, so
 * `.brand-mark` / `.m-brand-mark` colour it terracotta in both themes. Decorative.
 */
export function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        d="M3.5 19.5h17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M3.5 17C8 16.4 10.4 7.5 14 7.5c2.6 0 4.4 4.2 6.5 7.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="14" cy="7.5" r="2.25" fill="currentColor" />
    </svg>
  )
}
