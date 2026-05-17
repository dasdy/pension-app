/**
 * Short explanations and external links for jargon in info popovers and the
 * Assumptions page. Use `gl()` in HTML strings; use `<GlossaryLink>` in JSX.
 */
export type GlossaryTerm =
  | 'pit'
  | 'fx'
  | 'ar1'
  | 'glidepath'
  | 'cap'
  | 'monteCarlo'
  | 'sigma'
  | 'rho'
  | 'ceterisParibus'
  | 'annuity'

export interface GlossaryEntry {
  href: string
  /** Shown as the link tooltip and for screen-reader context */
  title: string
  /** Default visible label when none is passed */
  label: string
}

export const GLOSSARY: Record<GlossaryTerm, GlossaryEntry> = {
  pit: {
    label: 'PIT',
    title: 'Personal income tax — tax on employment and investment income',
    href: 'https://en.wikipedia.org/wiki/Personal_income_tax',
  },
  fx: {
    label: 'FX',
    title: 'Foreign exchange — currency conversion and exchange-rate moves',
    href: 'https://en.wikipedia.org/wiki/Foreign_exchange_market',
  },
  ar1: {
    label: 'AR(1)',
    title:
      'Autoregressive model of order 1 — each year’s inflation shock partly carries into the next (ρ)',
    href: 'https://en.wikipedia.org/wiki/Autoregressive_model#Example:_An_AR(1)_process',
  },
  glidepath: {
    label: 'glidepath',
    title:
      'Glide path — gradually shifting portfolio mix (e.g. from equities toward bonds) as you age',
    href: 'https://en.wikipedia.org/wiki/Lifecycle_investing',
  },
  cap: {
    label: 'cap',
    title:
      'Cap — legal maximum (contribution, bonus, or deduction) set by tax or product rules',
    href: 'https://en.wikipedia.org/wiki/Contribution_limit',
  },
  monteCarlo: {
    label: 'Monte Carlo',
    title: 'Monte Carlo simulation — many random scenarios to show a range of outcomes',
    href: 'https://en.wikipedia.org/wiki/Monte_Carlo_method#Finance',
  },
  sigma: {
    label: 'σ',
    title: 'Sigma (σ) — standard deviation; how much yearly inflation typically swings around the mean',
    href: 'https://en.wikipedia.org/wiki/Standard_deviation',
  },
  rho: {
    label: 'ρ',
    title: 'Rho (ρ) — persistence; how strongly last year’s inflation shock affects this year (AR(1))',
    href: 'https://en.wikipedia.org/wiki/Autocorrelation',
  },
  ceterisParibus: {
    label: 'ceteris paribus',
    title: 'Latin: “all else equal” — change one input, hold the rest fixed',
    href: 'https://en.wikipedia.org/wiki/Ceteris_paribus',
  },
  annuity: {
    label: 'annuity-style',
    title:
      'Level payment amortisation — fixed monthly draw so the pot is spent down by life expectancy',
    href: 'https://en.wikipedia.org/wiki/Amortization_calculator',
  },
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

/** Inline glossary link for HTML info bodies (`dangerouslySetInnerHTML`). */
export function gl(term: GlossaryTerm, text?: string): string {
  const entry = GLOSSARY[term]
  const label = text ?? entry.label
  return (
    `<a class="glossary-link" href="${entry.href}" target="_blank" rel="noopener noreferrer" ` +
    `title="${escapeAttr(entry.title)}">${label}</a>`
  )
}
