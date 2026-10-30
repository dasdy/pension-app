import { GLOSSARY } from './glossary'
import { MC_PATH_COUNT } from './mcConfig'

/**
 * Reference to an (i)-popover blurb in the i18n catalogs. The catalog entry at
 * `key` is `{ title, body, linkText? }`: `title` is plain text (popover heading
 * and aria-label), `body` is glossary-HTML (`{{gl:term}}` placeholders),
 * interpolated with `params`. The `link` URL stays here in code; its label is
 * the catalog `linkText` (default "Learn more").
 */
export interface InfoRef {
  /** Namespaced catalog key of the `{ title, body, linkText? }` object, e.g. `'info:fi'`. */
  key: string
  params?: Record<string, string | number>
  link?: string | undefined
}

/**
 * Centralized (i)-popover blurbs that are not country-specific; prose lives in
 * `src/i18n/locales/<lang>/info.json`. Product-specific blurbs (Stocks, DPS,
 * ISA, SIPP, …) are keyed from their `ProductDef` in `lib/countries/<country>.ts`.
 */
export const INFO = {
  simulations: { key: 'info:simulations', params: { paths: MC_PATH_COUNT } },
  currentAge: { key: 'info:currentAge' },
  lifeExp: {
    key: 'info:lifeExp',
    link: 'https://en.wikipedia.org/wiki/List_of_countries_by_life_expectancy',
  },
  salary: { key: 'info:salary' },
  investRate: { key: 'info:investRate' },
  necessary: { key: 'info:necessary' },
  fi: { key: 'info:fi' },
  coastFi: { key: 'info:coastFi' },
  goalSeek: { key: 'info:goalSeek' },
  returnRate: { key: 'info:returnRate' },
  fees: { key: 'info:fees', link: 'https://en.wikipedia.org/wiki/Total_expense_ratio' },
  withdrawTax: { key: 'info:withdrawTax' },
  /** Needs `params.provider` (glossary-HTML) — see `StatePensionSection`. */
  statePension: { key: 'info:statePension' },
  inflation: { key: 'info:inflation' },
  modelInflationVolatility: { key: 'info:modelInflationVolatility', link: GLOSSARY.ar1.href },
  scaleContributions: { key: 'info:scaleContributions' },
  taxDeductionRefund: { key: 'info:taxDeductionRefund' },
  employerMatch: { key: 'info:employerMatch' },
  scaleSalary: { key: 'info:scaleSalary' },
  retirementReturn: { key: 'info:retirementReturn' },
  withdrawalMode: {
    key: 'info:withdrawalMode',
    link: 'https://en.wikipedia.org/wiki/Trinity_study',
  },
  withdrawalStrategy: { key: 'info:withdrawalStrategy' },
  // Monte Carlo crisis panel (Visuals) — "explain like I'm five" blurbs.
  eli5Factors: { key: 'info:eli5Factors' },
  eli5InflationOn: { key: 'info:eli5InflationOn' },
  eli5InflationOff: { key: 'info:eli5InflationOff' },
  eli5Drawdown: { key: 'info:eli5Drawdown' },
  eli5Crisis: { key: 'info:eli5Crisis' },
} satisfies Record<string, InfoRef>

/**
 * Inline prose popover content. Transitional: still used by country `ProductDef`
 * info fields until they are keyed (Phase 1c of docs/plans/i18n-uk.md); new code
 * should use `InfoRef`.
 */
export interface InfoContent {
  /** Plain text only — rendered in the popover heading and aria-label. */
  title: string
  /** Glossary-HTML string (`{{gl:term}}` via `gl()`), rendered via `dangerouslySetInnerHTML`. */
  body: string
  link?: string | undefined
  linkText?: string | undefined
}
