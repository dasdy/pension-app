# 06: Breaches of the `pension-app/CLAUDE.md` conventions (P2)

> **Done 2026-11-23** (commit `67b7a31`). A–D are fixed, E was already done, and F is left for opportunistic renames. Deviation from the suggested fix: compact values keep the `k`/`M` suffix (only the decimal separator follows the locale), because Intl `notation: 'compact'` would print Czech or Ukrainian words inside the English UI. `fmt.pct` appends an unspaced `%` so it matches the `{{value}}%` catalog strings.

Shared rules: [README.md](README.md).

## Rules that already pass (don't regress them)

- `useTranslation(['common', …])` lists common first: 49 of 49 array calls. The 19 bare calls use only `common` keys.
- No `<Trans>`. No `toLocaleString` or `Intl` calls in components.
- VisualsView chart-option memos all include `t` (8 of 8, roughly `VisualsView.tsx:68-99`).
- Formatters branch on the series `id`, not its name (`stackedPortfolio.ts:73`, `monteCarlo.ts:58-60`).
- countryText helpers are used for profile names.

## Violations

### A. Numbers bypass `src/lib/format.ts` (documented rule: "digits follow the country")

- There are 32 `.toFixed(` calls in components and views that feed visible text, for example:
  - `ProductReturnFields.tsx:52-54`
  - `InvestmentRateSection.tsx:79-106`
  - `DashboardView.tsx:118,127,227`
  - `CrisisPanel.tsx:36-37`
  - `MobileContribDonut.tsx:129`
  - both tornados (`… * 100).toFixed(1)`, verified)
- `fmt.pct` has 0 callers.
- `format.ts` itself uses `toFixed` for compact values ("1.9M Kč", "5 k Kč") and for percentages, so it isn't locale-aware for decimals.
- **Visible result:** "0,2 %" and "6.80% (7.00% − 0.20%)" appear in the same panel. Compact precision also differs: desktop shows "5 236 Kč" and mobile shows "5 k Kč".
- **Fix:**
  - Make `fmt.pct`, `fmt.decimal` and the compact formatters use `Intl.NumberFormat(country.currency.locale, …)`, including `notation: 'compact'`.
  - Replace the call sites.
  - Add an ESLint `no-restricted-syntax` ban on `.toFixed` under `src/components` and `src/views`.
  - Add unit tests in `src/lib/format.test.ts` (create it if missing) for the CZ, UA and US locales.

### B. Undefined design tokens (verified)

- `var(--warn-1, …)` and `var(--warn-2, …)` are used at `DashboardView.tsx:378-379` and `MobileCanvas.tsx:146-147`, but `tokens.css` never defines them, so the fallbacks always render.
- Define them in `tokens.css`, or switch to an existing token.

### C. Chart palette and font bypass tokens

- There are 24 hex literals in `src/components/charts/chartOptions/*`, some of them off-palette: `#d1495b` and `#2a9d8f` (`endingBalanceHistogram.ts:45`), `#8b6914`, and `#8a7f6a` four times (`stackedPortfolio.ts:121`, `monteCarlo.ts:79,142`).
- `_shared.ts:6` exports `font`, but 25 SVG `fontFamily` literals ignore it: 15 in `MoneyFlowSankey.tsx` and 5 in `LifeRoadmap.tsx`, among others.
- **Fix:** add a chart palette module in `_shared.ts` that reads the CSS tokens (or mirrors them in one place), and use the shared `font` constant everywhere.

### D. MobileCanvas memoization and store subscription

- `MobileCanvas.tsx:346, 357, 386, 452, 465, 485` build 6 ECharts options inline with no `useMemo`. This defeats `memo(EChart)` and works against the "memo deps include `t`" rule.
- `MobileCanvas.tsx:110` calls `useAppStore()` with no selector, so the component re-renders on every store change.
- **Fix:** wrap each option in `useMemo` with `t` in its deps, and use selectors (`useShallow`).

### E. Hard-coded user-facing strings

- ~~`MobileTornado.tsx` has `'+1%'`, `'+25%'` and `` `σ = …` `` (around line 219).~~ Done with 01: these are now `charts:tornado.side.*` keys.
- Move them to the `charts` namespace in both en and uk.

### F. Naming consistency (low priority)

- The store-slice prop is called `state` in 9 files and `appState` in 8. Summaries are variously named `summary`, `baseSum` and `picked`.
- Pick one name for each when you next touch these files. No dedicated sweep is needed.

## Suggested skills

- `tdd`: format.ts locale tests first.
- `simplify` or `code-simplifier:code-simplifier`: mechanical call-site replacement.
- `code-review`: when finished, to check against the CLAUDE.md standards.
