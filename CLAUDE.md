# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Git

- **Never** put a `Co-Authored-By` / "Co-authored" trailer (or any similar co-author attribution) in commit messages. It must never appear in this repository.

## Commands

- `npm run dev` — Vite dev server.
- `npm run build` — `tsc -b && vite build` (type-check is part of build; do not skip it).
- `npm run typecheck` — `tsc -b` only (type-check without the `vite build` step).
- `npm run ci` — Rails-style aggregate (`scripts/ci.mjs`): runs typecheck, format:check, lint, unit + e2e tests in sequence, never stops at the first failure, and exits non-zero listing which task(s) failed. Tests use the `dot` reporter for minimal output. Run this before declaring a change green.
- `npm run lint` — Oxlint (type-aware via `oxlint-tsgolint`) across the repo; ignores `dist/` / coverage / Playwright artifacts (see `.oxlintrc.json`).
- `npm run format` / `npm run format:check` — Oxfmt (Prettier-compatible; config in `.oxfmtrc.json`).
- `npm run test` — Vitest one-shot. `npm run test:watch` for TDD. Single test: `npx vitest run src/lib/calc.test.ts -t "name"`.
- `npm run test:e2e` — Playwright end-to-end suite under `e2e/`. Auto-starts Vite via `webServer` in `playwright.config.ts` (uses `localhost:5173`; reuses an already-running dev server outside CI). `test:e2e:ui` opens the Playwright UI runner; `test:e2e:headed` shows the browser. Single spec: `npx playwright test e2e/tabs.spec.ts`.
- `npm run screenshots:chrome` — Playwright (`channel: 'chrome'`) captures `docs/screenshots/chrome-*.png`. Requires the dev server running on `http://127.0.0.1:5173/` (override via `BASE_URL=...`).
- `npm run coverage` — combined unit + e2e coverage report. Runs vitest with the istanbul provider, then Playwright with `COVERAGE=1` (which makes `vite-plugin-istanbul` in `vite.config.ts` instrument the served bundle and forces a fresh dev server so a stale `npm run dev` can't poison the run), then `nyc report` merges both into `coverage/combined/index.html`. Sub-targets: `coverage:unit`, `coverage:e2e`, `coverage:report`. The e2e dump relies on `e2e/coverage-fixture.ts` — new specs must import `{ test, expect }` from `./coverage-fixture`, not `@playwright/test`, or their lines won't be counted.

Vitest is configured in `vite.config.ts` with `environment: 'node'` and only picks up `src/**/*.test.ts` — component/JSX tests are not wired up despite `@testing-library/react` and `jsdom` being installed. UI behavior is covered by Playwright in `e2e/` instead (real Chrome via `channel: 'chrome'`, so no chromium download is needed).

### Verifying UI changes

**Don't probe the running dev server with curl, ad-hoc Node scripts, or one-off `node /tmp/foo.mjs` Playwright snippets.** When you need to verify a UI behaviour, add a Playwright spec under `e2e/` and run it via `npx playwright test e2e/<name>.spec.ts`. The Playwright `webServer` config will spin up its own Vite if needed, and the test becomes a regression check instead of throw-away verification. Same rule for capturing screenshots: extend `e2e/` or `scripts/screenshots.ts`, don't write a temp script. Playwright runs with `reducedMotion: 'reduce'` so hero figures (`TweenNumber`) change instantly; a spec that tests the count-up sets `test.use({ reducedMotion: 'no-preference' })`.

## Architecture

Single-page React 19 + TypeScript app (Vite). Five tabs (`dashboard`, `inputs`, `visuals`, `assumptions`, `faq`) selected by a single Zustand store; `App.tsx` is a switch on `activeTab`. `DashboardView` is eager; the other four are `React.lazy` (so don't import them statically without a reason).

### State flow

`src/store/useAppStore.ts` is the only store. It holds the user-editable `AppState` (demographics, salary, inflation, per-country product rows, Monte Carlo crisis config, real/nominal toggle) plus UI state (`activeTab`). Persisted to `localStorage` under key `pension-app-state-v2` via `zustand/middleware`'s `persist`; the `partialize` allowlist determines what survives a reload — add new persisted fields there. Country-specific inputs live in `statesByCountry` keyed by country id and are restored on `setCountry`; `COUNTRY_SLICE_KEYS` is the source of truth for which fields are per-country (so a UA contractor mode doesn't leak into CZ). `merge` re-overlays defaults for `mcCrisis` and `products` so newly-added product keys / crisis fields appear after an upgrade.

`pickAppState()` extracts a structured-clonable slice (no functions) — required for any code that wants to `structuredClone` the state for what-if simulations (e.g. tornado/Monte Carlo runs that mutate a copy without touching the live store).

### Calculation core (`src/lib/calc.ts`)

All projections funnel through the `calc` object. `calc.ts` is a thin **facade**: the engine lives in
`src/lib/projection/` — `contributions.ts` (accumulation inputs), `withdrawal.ts` (draw sizing, state
pension), `ledgers.ts` (the `DrawLedger` gross-draw/withdrawal-tax bookkeeping), `simulate.ts` (the
year-by-year loop), and `summary.ts` (`summary`/`pick` + FI/coast/replacement helpers). Import `calc`
(and named helpers) from `./calc` as before — it re-assembles the object and re-exports the stable surface;
don't reach into `projection/*` from outside the facade. Key invariants:

- `simulate(state)` produces a year-by-year `series` from `currentAge` → `lifeExp`, switching from accumulation to drawdown at `retireAge`. Drawdown compounds **monthly** (12 inner steps per year) — the planned real draw is a monthly annuity, and annual one-step compounding would systematically undervalue withdrawals. Don't "simplify" this loop.
- `annualInvestedForYear(state, yearOffset)` applies `contribScaleFactor` (inflation-scaled contributions if `scaleContributionsWithInflation`) and adds DPS / stavební spoření state bonuses via `effectiveMonthly`.
- `summary(state)` returns both nominal and real-terms figures. The Real toggle never re-runs the simulation; it picks fields via `calc.pick(state, summary)`, which deflates the nominal series in place. UI components should consume `pick()` rather than computing real values themselves.
- `calc.netSalary(state, gross)` delegates to the active country's `country.netSalary(gross)`. Each country's payroll is intentionally _simplified_ (not statutory-complete) — see the comment in that country's file (e.g. `countries/cz.ts`).
- `calc.netSalary(state, gross)` routes through an individual-contractor regime when `state.contractorMode` is set AND the active country defines `CountryProfile.contractor`. The IC formula interprets the salary input as monthly revenue. To add an IC regime for a new country, set `country.contractor = { checkboxLabelKey, modes: [...] }` (each mode carries a `labelKey`) — the InputsPanel checkbox + selector appear automatically. `state.contractorMode` is stored per-country (it's in `COUNTRY_SLICE_KEYS`), so a UA `fop-3` selection doesn't leak into CZ.

### Country profiles (`src/lib/countries/`)

The app is multi-country. `src/lib/countries/index.ts` exports `COUNTRIES` (registry), `DEFAULT_COUNTRY_ID = 'cz'`, and `getCountry(id)`. Each country is one file (`cz.ts`, `uk.ts`, `ua.ts`, …) that exports a `CountryProfile` (see `countries/types.ts`).

Country files (and all of `src/lib/`) are **React-free** — an Oxlint `no-restricted-imports` rule (see `.oxlintrc.json`) forbids importing `react`/`react-dom`/`components/*` there. This keeps the Monte Carlo Web Worker (`src/lib/mcWorker.ts`, which imports `getCountry`) from dragging React + Fast-Refresh into its bundle. Consequently, and because of i18n (see Localization), profiles hold **catalog keys, never prose**: `nameKey`, `payrollBreakdownNoteKey`, `contractor.checkboxLabelKey`, product `nameKey`/`shortNameKey`/`noteKey`, `info*: InfoRef`, and `modes[].breakdownNote` as a `MsgDescriptor` (or a function returning one). The text lives in `src/i18n/locales/<lang>/countries.json` (`countries:<id>.…`; shared EUR helper copy is under `countries:eu.…`). Note-like strings are glossary-HTML (`{{gl:term}}`) rendered via `<GlossaryHtml>`, not JSX. The exception is `modes[].labelKey`, which is plain text (it renders inside a native `<option>`).

A `CountryProfile` is the single source of truth for: default demographics, salary, inflation (incl. optional `inflationVolatility` AR(1) params used by Monte Carlo), `netSalary(gross)` payroll function, `payrollBreakdownNoteKey`, optional `contractor` regime, the country's `products: ProductDef[]` (ordered, with accent colours and per-product factor mix), `contributionBenefits` (tax-deduction pools, employer matches, state subsidies — drives both the engine and the per-product UI notes), `livingStandardsMonthly` bands, and `currency: CurrencyDef` (code/symbol/symbolPosition/locale). Edit defaults in the country file, not in components or calc.

Product iteration goes through `getCountry(state.countryId).products` — there is no global `PRODUCTS` list. Per-country payroll has dedicated tests (`hr.netSalary.test.ts`, `nl.netSalary.test.ts`, `pt.netSalary.test.ts`, `uk.netSalary.test.ts`, `pl.contractor.test.ts`, `uk.contractor.test.ts`).

`src/lib/monteCarlo.ts` is independent of `simulate`. It uses a deterministic LCG seeded from inputs (so identical inputs produce identical bands across renders), 200 paths, a three-factor correlated-shock model (equity / bonds / cash via `src/lib/factorModel.ts`) applied per product using each product's `factorMix`, with optional crisis-window overrides from `CRISIS_PRESETS`. Drawdown grows the pot at the same scalar `retirementReturn − fees` the deterministic engine uses (so cutting `retirementReturn` slows the simulated pot the same way), with a glidepath-derived noise scale. Real-mode deflation is applied to the bands at the end.

### Views and components

- `views/DashboardView.tsx` — KPI summary, breakdown, product comparison.
- `views/InputsView.tsx` — full-page inputs editor (the same `InputsPanel` content surfaced as a dedicated tab).
- `views/VisualsView.tsx` — all charts (trajectory, gauges, waterfall, life roadmap, Monte Carlo, tornado sensitivities, money-flow Sankey).
- `views/FaqView.tsx` — static FAQ; lazy-loaded.
- `views/AssumptionsView.tsx` — narrative of what is and isn't modelled per country.
- `components/inputs/InputsPanel.tsx` is the sidebar shared by Dashboard/Visuals; mutations go through store actions (`setField`, `setProduct`, `setInvestmentRate`).
- `components/charts/EChart.tsx` is a thin `echarts-for-react` wrapper. Use it for new charts; raw ECharts imports elsewhere are unusual.

### Conventions worth knowing

- Currency is per-country (`country.currency`: code/symbol/position/locale). `src/lib/format.ts` never looks up the country itself: callers pass the `CurrencyDef` (`fmt.money`/`moneyShort`) or its `locale` (`fmt.decimal`, `fmt.pct`, `fmt.number`, `fmt.numberShort`); components without a country in scope use `useCountryLocale()`. `.toFixed()` is Oxlint-banned (`no-restricted-properties`) in `src/components`/`src/views`. Compact values keep the `k`/`M` suffix and only the decimal separator follows the locale. Real vs nominal is a runtime toggle (`state.realMode`), not separate code paths.
- Adding a new country means a new file under `src/lib/countries/` + an entry in `COUNTRIES` (+ its strings in the i18n catalogs, see Localization); no other code should need to change.
- For locale-specific concepts (taxes, regimes, agencies), use the **original-script abbreviation** (e.g. `ЄСВ`, `ФОП`, `НПФ`, `OSVČ`, `DPS`) or, if that's impractical, a real English translation (e.g. `PIT`). **Never use a Latin transliteration** of the native abbreviation — `ESV` for `ЄСВ` is wrong; `ЄСВ` (or, distantly, "unified social contribution") is right. Terms are registered in `src/lib/glossary.ts`; labels live in `src/i18n/locales/<lang>/glossary.json`, and the `title` tooltip can carry the long form in either language.
- Numeric fields use `components/inputs/NumInput` (or `PctInput`), never a raw `<input type="number">`. It commits only finite values inside `[min, max]` and clamps or reverts on blur. Age bounds and the `currentAge ≤ retireAge < lifeExp` rule live in `src/lib/ageBounds.ts`. The store setters and `merge` enforce them, so don't re-implement them in components.
- **Overlays**: every pop-up (info/glossary popovers, the mobile menu and sub-views, `ConfirmDialog`) is built on `components/overlay/Overlay.tsx`. Never render `<dialog open>` or hand-roll Escape, outside-click or focus handling. `modal` = `showModal()` (inert page, Tab wrap, backdrop click); non-modal = `<dialog popover="manual">` (Esc, outside click, Tab-out and scroll close it). The overlay is open while mounted, and its parent unmounts it from `onClose`. A shared stack ensures Esc and Tab only act on the topmost overlay, and focus returns to the opener. Result changes are announced by `ResultsAnnouncer` (a polite `<output>`), not `role="alert"`. Spec: `e2e/overlays.spec.ts`.
- **Text size and colour (WCAG AA)**: no UI text below 12px, chart annotations included. Use `var(--fs-min)` in CSS and `FS_MIN` in chart options; `src/styles/typeFloor.test.ts` fails on anything smaller. Accent hues (`--sage`, `--terracotta`, `--blue`, `--amber`, `--risk`) are for fills. Colour roles: terracotta is brand/action (and a product accent), `--risk` (crimson) is the only "worse/risk" red, sage is accumulation/better, slate `--blue` is the drawdown phase. When they colour **text**, use the `--*-ink` tokens (≥ 4.5:1, guarded by `tokens.contrast.test.ts`). For product accents use `accentHeader()` (a filled header with text) or `accentInk()` (accent-coloured text) from `src/lib/contrast.ts`.
- **Styling**: CSS sizes, radii, gaps and z-index come from the scales in `tokens.css` (`--fs-*`, `--r-*`, `--space-*`, `--z-*`), guarded by `typeFloor`/`spacing`/`zIndex.test.ts`. Inline `style={{…}}` is only for data (bar widths, accent colours, positions); `inlineStyle.test.ts` ratchets the count and bans inline font sizes, margins and paddings. Reuse the primitives before hand-rolling markup: `SegmentedToggle`, `ReadoutBox`/`PercentileStrip`, `KpiTile`, `ChartCard` (`variant="mobile"`), `ProseCard`, `CountrySelect`, `ResetControl`. The one breakpoint is `MOBILE_MAX_PX` (`lib/breakpoints.ts`, 900px; the query is screen-only so print keeps the desktop layout).
- Educational-only disclaimer in README — keep tax/return numbers as user-editable assumptions, not hard-coded "advice".

### Localization (EN + UK)

UI language is a runtime EN/УКР switch (react-i18next). Plan and phase status: `docs/plans/i18n-uk.md`.

- **State**: `uiLanguage` in `useAppStore` — global and persisted, deliberately **not** in `COUNTRY_SLICE_KEYS`. `setUiLanguage` lazy-loads the uk catalogs, then switches i18next and `<html lang>`. `main.tsx` activates a persisted language before first render.
- **Catalogs**: `src/i18n/locales/{en,uk}/<namespace>.json`, registered in each locale's `index.ts`. en is bundled statically and is the fallback; uk is a lazy chunk. Keys are `namespace:section.item` with camelCase leaves; `common` is the default namespace. `t()` keys are type-checked against the en catalogs (`src/i18n/i18next.d.ts`). A key missing from en throws in dev/test (including the e2e dev server).
- **Keys in data, `t()` at render**: `src/lib` must not import `i18next`/`react-i18next`/`src/i18n` (Oxlint-enforced, the same rule that keeps it React-free for the MC worker). Lib code that produces user-facing text returns a `MsgDescriptor` (`src/lib/msg.ts`, `{ key, params }`); components resolve it with `tMsg(t, d)` from `src/i18n/msg.ts`. Never bake prose into module-level constants, because they can't react to a language switch.
- **Numbers**: format with `src/lib/format.ts` (country locale) _before_ interpolating. Don't use i18next number formatting; digits follow the country, not the UI language. No string concatenation across keys; use `{{var}}`.
- **Plurals**: CLDR suffixes. en uses `_one`/`_other`; uk **must** have `_one`/`_few`/`_many`/`_other`.
- **Chart colours/fonts**: ECharts and SVG charts can't read CSS vars. Use `chartColors`, `font` (mono) and `fontSans` from `chartOptions/_shared.ts`, not hex or font-family literals. `chartColors` mirrors `tokens.css`, so keep the two in sync. Builders always use the light values: in the dark theme (`<html data-theme='dark'>`, from the persisted `theme` store field), `EChart.tsx` swaps them via `recolorForDark` and `chartThemeDark` (`chartOptions/darkTheme.ts`, which mirrors the dark block of tokens.css).
- **Charts**: ECharts option builders take a trailing `t: ChartT` (`components/charts/chartOptions/_shared.ts`) and every `useMemo` that builds an option must list `t` in its deps, or charts keep the old language after a switch. Formatters branch on a series `id`, never on its (translated) `name`.
- **Glossary links in catalog HTML**: write `{{gl:term}}` or `{{gl:term|custom text}}`, never the button markup. `expandGlossary()` (`src/i18n/glossaryHtml.ts`) expands them. HTML in catalogs is only allowed for strings rendered through `<GlossaryHtml>`/popovers.
- **Components**: `useTranslation(['common', '<ns>', …])` (common first) and `ns:`-prefixed keys for non-`common` namespaces — keeps `t` typed against the catalogs and assignable to `tMsg`. Resolve profile names with `src/i18n/countryText.ts` (`countryName`, `productName`, `productShortName`, `statePensionText`). Sentences with inline markup are `*Html` keys rendered via `<GlossaryHtml>` — no `<Trans>`.
- **Parity**: `src/i18n/parity.test.ts` requires identical en/uk key trees (plural-aware, same `{{vars}}`) for every namespace not in `PENDING_NAMESPACES`; a pending namespace may ship a partial uk catalog (its keys must be a subset of en's).
- Terminology rules from "Conventions" (original-script abbreviations, no transliteration) apply to uk copy too.
