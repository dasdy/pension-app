# Ukrainian localization (EN + UK switcher) — implementation plan

**Status: Phases 0–6 done (Phase 6: 2026-11-07); Phase 7 next.** Mark phases/steps `✅ DONE (date)` in place as they land, like `open-tasks-2605.md`.

## Decisions (locked in with the user, 2026-07-10)

1. **Language model**: English stays the default; a runtime **EN / UK switcher** is added. Locale is
   global (not per-country) and persisted.
2. **Scope**: **everything** — UI chrome, charts, inputs, glossary (~200 terms), info popovers, FAQ,
   Assumptions narrative, data-source notes, and product content for **all 11 countries**.
3. **Mechanics**: **react-i18next** (with `i18next` core). See "Architecture" for how this coexists
   with the React-free `src/lib` rule.
4. **Translations**: written by Claude agents during implementation; the user reviews in-app.

## Why the design below (read before coding)

Three existing constraints shape everything:

- **`src/lib` is React-free** (ESLint `no-restricted-imports`) and the Monte Carlo worker
  (`src/lib/mcWorker.ts`) imports `getCountry`. We extend this rule: **`src/lib` must not import
  `i18next` or `react-i18next` either.** Otherwise the worker bundle drags in the i18n runtime and
  every catalog.
- **Module-level string constants can't react to a language switch.** `GLOSSARY`, `INFO`, and every
  `CountryProfile` are module-level objects whose strings (including `gl()` template literals) are
  baked at import time. Translating them in place would freeze the language at first load.
- **~358 e2e assertions match English text.** English stays the default locale, so the existing
  suite keeps passing untouched; Ukrainian gets its own specs.

Hence the core principle: **keys in data, `t()` at render.**

- Data modules (country profiles, `INFO`, `GLOSSARY`) hold **catalog keys**, not prose.
- Lib functions that produce user-facing strings return **message descriptors** `{ key, params }`;
  React components resolve them.
- All prose lives in JSON catalogs under `src/i18n/locales/{en,uk}/`. Moving English prose out of
  `src/lib` into catalogs also shrinks the worker bundle (a free win).

## Architecture

### Module layout

```
src/i18n/
  index.ts            # i18next init, lazy uk loader, language <-> store sync, html lang sync
  msg.ts              # MsgDescriptor type { key, params? } + tMsg(t, d) resolver
  glossaryHtml.ts     # {{gl:term}} / {{gl:term|Custom text}} placeholder expander
  i18next.d.ts        # CustomTypeOptions: resources typed from the en catalogs (compile-time key check)
  locales/
    en/  common.json inputs.json dashboard.json charts.json info.json glossary.json
         countries.json assumptions.json faq.json
    uk/  (same files, same key trees)
```

- **en catalogs are statically imported** (they replace strings already in the bundle — net-zero
  size). **uk catalogs are lazy**: `import('./locales/uk/…')` + `addResourceBundle`, awaited before
  `changeLanguage('uk')` resolves. On boot, if the persisted language is `uk`, `main.tsx` awaits the
  load before rendering (no flash of English). Set `react: { useSuspense: false }`.
- **Missing-key guard**: `missingKeyHandler` throws in dev/test (`import.meta.env.DEV`), falls back
  to English in production (`fallbackLng: 'en'`).
- **Type safety**: `i18next.d.ts` declares `CustomTypeOptions.resources = typeof enResources`, so
  `t('inputs:salary.label')` is compile-checked (`tsc -b` is already part of `npm run build`).

### Language state

- New store field `uiLanguage: 'en' | 'uk'` in `useAppStore` + `setUiLanguage(lang)` action.
  **Global — do NOT add it to `COUNTRY_SLICE_KEYS`** (switching country must not switch language).
  Persist it: add to `partialize` (alongside `activeCountry`/`statesByCountry`) and read it in
  `merge`. Additive change — the `pension-app-state-v2` key does not need a version bump.
- `setUiLanguage` awaits the uk bundle, calls `i18n.changeLanguage`, sets
  `document.documentElement.lang`. `index.html` keeps `lang="en"` as the static default.

### Catalog conventions (all phases must follow these)

- **Key naming**: `namespace:section.item`, camelCase leaves. Country content:
  `countries:cz.products.dps.note`, `countries:cz.name`, etc.
- **No string concatenation** across keys; use interpolation `{{var}}`. Numbers/currency are
  formatted by the existing `src/lib/format.ts` (per-country locale) **before** interpolation — do
  not use i18next number formatting; digits/grouping follow the country, not the UI language.
- **Plurals**: i18next Intl.PluralRules suffixes. English: `_one`/`_other`. Ukrainian **must**
  provide `_one`/`_few`/`_many` (and `_other` for fractions): `рік / роки / років`.
- **HTML in catalogs** is allowed only in keys rendered through the existing
  `<GlossaryHtml>`/popover pipeline (they already use `dangerouslySetInnerHTML`). Convention: name
  them `*Html` or place them in `info`/`glossary`/`countries` namespaces where everything is
  glossary-HTML.
- **Glossary placeholders**: catalogs never hard-code the `<button data-glossary-term>` markup.
  They write `{{gl:pit}}` (default label) or `{{gl:swr|4% withdrawal rate}}` (custom text).
  `src/i18n/glossaryHtml.ts` expands placeholders to the existing button markup, translating the
  default label via `glossary:<term>.label`. `GlossaryHtml` applies the expander.
- **Terminology (per CLAUDE.md — non-negotiable)**: original-script abbreviations, never Latin
  transliteration. In Ukrainian copy: ПДФО, ЄСВ, ФОП, НПФ, ОВДП, НСЖ stay as-is; foreign product
  names (ISA, SIPP, 401(k), Roth IRA, Riester, DPS, OSVČ, paušál, Box 3, AOW…) stay in original
  script with a Ukrainian explanation. Generic finance terms translate: drawdown → зняття коштів /
  фаза виплат, compounding → складні відсотки, contribution → внесок, fees → комісії, wrapper →
  інвестиційна оболонка, state pension → державна пенсія, life expectancy → очікувана тривалість
  життя, net/gross → чиста/брутто (з урахуванням контексту — "до оподаткування / після
  оподаткування" where clearer).
- **Links**: prefer the Ukrainian Wikipedia article when a substantive one exists; otherwise keep
  the English URL. `href`s stay in code (they're not translated per se — uk overrides go in the uk
  glossary catalog as an optional `href` field the popover host prefers when present).
- **Expect +20–30% text length** in Ukrainian. Never fix overflow by abbreviating meaning; flag
  layout issues to Phase 8 instead.

### Testing strategy

- Existing English e2e + unit suites keep passing **unmodified in wording** (default locale = en).
  Unit tests that assert lib-produced strings switch to asserting **descriptor keys** (or resolve
  them against the imported en catalog — preferred, so catalogs stay covered).
- New **catalog-parity unit test** (`src/i18n/parity.test.ts`): en and uk key trees must be
  identical per namespace (missing and extra keys both fail). During phases where a namespace is
  intentionally untranslated, list it in an explicit `PENDING_NAMESPACES` array in the test —
  shrinking that array is part of each phase's definition of done.
- New uk e2e specs (Phase 8) — **must import `{ test, expect } from './coverage-fixture'`**, per
  repo convention. No ad-hoc dev-server probing; every verification is a spec.
- Every phase ends with `npm run ci` green.

---

## Phase 0 — i18n foundation (no visible translation yet) ✅ DONE (2026-10-30)

Everything compiles and behaves exactly as today; the only visible change is the switcher.

1. `npm i i18next react-i18next` (no other i18n deps; lazy loading is a plain dynamic import).
2. Create `src/i18n/index.ts`, `msg.ts`, `glossaryHtml.ts`, `i18next.d.ts`, and
   `locales/en/common.json` + `locales/uk/common.json` (start with the switcher's own labels and
   tab names). Wire init into `src/main.tsx` (await init before render).
3. Store: add `uiLanguage` + `setUiLanguage` to `useAppStore` (persisted, global — see above).
   Subscribe i18next + `document.documentElement.lang` + `document.title` refresh to it.
4. Switcher UI: a compact EN/UK control in `components/layout/TopBar.tsx` and in the mobile menu
   (`components/mobile/MobileMenuSheet.tsx`). Accessible: `aria-pressed`/radio semantics, labelled.
5. ESLint: extend the `src/lib` `no-restricted-imports` rule to also forbid `i18next` and
   `react-i18next` (keeps the worker clean and enforces the descriptor pattern).
6. Tests: `src/i18n/parity.test.ts` (with `PENDING_NAMESPACES` covering everything but `common`);
   `e2e/i18n-switch.spec.ts` — switch to UK, assert `<html lang="uk">` + tab labels change +
   persists across reload; switch back.
7. Update `pension-app/CLAUDE.md`: replace the "don't introduce i18n machinery" caveat with a short
   "Localization" section documenting the conventions above (key naming, descriptor pattern,
   `{{gl:…}}`, plural forms, the extended lib import ban).

**Done when**: `npm run ci` green; switcher visible and persisted; tab labels translate; parity
test in place.

> Implementation notes: `MsgDescriptor` + `msg()` live in `src/lib/msg.ts` (lib may not import
> `src/i18n`); `src/i18n/msg.ts` re-exports the type and adds `tMsg`. Catalogs are registered per
> locale in `locales/{en,uk}/index.ts` (uk index = the lazy chunk). Switcher is
> `components/layout/LanguageSwitch.tsx`. Worker chunk baseline before Phase 1: 185.71 kB.

## Phase 1 — string-source refactors (English only, behavior-neutral) ✅ DONE (2026-10-30)

The architectural phase: move every string out of module-level data into en catalogs and keys. The
app must remain **pixel-identical in English**. Recommended to land as four separate commits/PRs
(1a–1d). No uk content yet beyond what Phase 0 added.

### 1a. Glossary mechanism (`src/lib/glossary.ts`, ~200 terms) ✅ DONE (2026-10-30)

- Move each entry's `label` + `title` into `locales/en/glossary.json` (`pit: { label, title }`).
  `GlossaryTerm` union and `href`s stay in `glossary.ts` (typed, React-free, no prose).
- `GlossaryPopoverHost` resolves label/title via `t('glossary:…')` at open time (it already looks
  up by term key at render — minimal change).
- `GlossaryHtml` runs the `{{gl:…}}` expander over its input.
- `gl()` keeps working during the transition (baked `<button>` markup still renders); it is
  **deleted at the end of Phase 1c** once no module-level caller remains. `glossary.usage.test.ts`
  is updated accordingly.

### 1b. Info popovers (`src/lib/info.ts`, ~40 blurbs) ✅ DONE (2026-10-30)

- `INFO` bodies/titles → `locales/en/info.json` (bodies keep HTML, `gl()` calls become `{{gl:…}}`).
- `InfoContent` becomes `{ titleKey, bodyKey, link?, linkText? }` — or, simpler and preferred:
  `InfoBtn` takes an **info key** (`info: MsgKey`) and resolves title/body itself via a small
  `useInfoContent(key)` hook (title = `t(key + '.title')`, body = expanded HTML). Update all
  consumers (`SalaryRow`, `GoalSeekCard`, `PlanSuccessHeadline`, all `inputs/sections/*`,
  `ProductReturnFields`, `ContributionBenefitsNote`, `StatePensionSection`, …).
- `linkText` moves to the catalog; `link` URL stays in code.

### 1c. Country profiles → keys (`src/lib/countries/*.ts`, 11 countries) ✅ DONE (2026-10-30)

Change `countries/types.ts` so every translatable field carries a **key** instead of prose, then
mechanically extract each country's strings into `locales/en/countries.json` under `<id>.…`:

| Field (current)                                                                    | Becomes                                                                                                                       |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `CountryProfile.name`                                                              | key `countries:<id>.name` (uk gets Чехія, Велика Британія, …)                                                                 |
| `payrollBreakdownNote`, `taxModelNote`, `subnationalNote`                          | keys (bodies with `{{gl:…}}`)                                                                                                 |
| `statePensionLabel`, `statePensionProvider`                                        | keys (`…Gloss` term fields unchanged)                                                                                         |
| `contractor.checkboxLabel`                                                         | key                                                                                                                           |
| `ContractorMode.label`                                                             | key (still plain text — rendered in `<option>`)                                                                               |
| `ContractorMode.breakdownNote` (string \| fn)                                      | `MsgDescriptor \| ((grossMonthly) => MsgDescriptor)` — numbers go in `params`, pre-formatted via `format.ts` at the call site |
| `ProductDef.name`, `shortName`, `note`                                             | keys                                                                                                                          |
| `ProductDef.info`, `infoReturnRate`, `infoWithdrawTax`, `infoContributionBenefits` | info keys into the `countries` namespace (`<id>.products.<key>.info` = `{title, body}`)                                       |

- Update every consumer (grep for `.name`, `.shortName`, `.note`, `payrollBreakdownNote`,
  `statePensionLabel`, `checkboxLabel`, `breakdownNote` across `src/components` + `src/views`) to
  `t()` the key. Chart legends/pie slices use `t(product.shortNameKey)`.
- `dataSources.ts`: category `title`s and source `note`s → `locales/en/faq.json` keys
  (`sources.<countryId>.…`); institution `label`s stay in code (proper names, untranslated).
- Keep all numeric/config fields untouched. Payroll tests (`*.netSalary.test.ts`,
  `*.contractor.test.ts`) are unaffected; fix any test that asserted label prose to assert keys or
  en-catalog lookups.
- After this step the worker bundle contains no prose — verify with a quick
  `npx vite build` + inspect the worker chunk size (record before/after in the PR description).
- Delete `gl()` (see 1a) once profiles no longer call it.

### 1d. Lib string-producers → descriptors ✅ DONE (2026-10-30)

Inventory (grep `src/lib` for quoted user-facing prose) and convert to `MsgDescriptor` returns —
known offenders: `chartVerdicts.ts` (`replacementVerdictLabel` and any verdict text),
`adequacyMeters.ts`, `longevity.ts` (percentile chip labels), `mcConfig.ts` (`CRISIS_PRESETS`
labels), `modeDelta.ts`, `needsVsIncome.ts`, `findBestProduct.ts`, `strategyCompare.ts`,
`withdrawalModeCompare.ts`, `benefitGauges.ts`, `salaryBreakdown.ts`, `contributionBenefits.ts`
(UI note builders), `drawdown.ts`/`withdrawalStrategy.ts` (strategy names), `survival.ts`,
`mcIncome.ts`. Pill **class names** (`pill-good` …) are not prose — leave them. Components resolve
with `tMsg(t, d)`. Their unit tests assert keys/params (or resolve via en catalog).

**Done when**: `npm run ci` green; English UI unchanged (spot-check via existing
`npm run screenshots:chrome` against pre-phase captures); no prose left in `src/lib` except keys;
`PENDING_NAMESPACES` unchanged (uk still pending); worker chunk shrank.

> **Phase 1 implementation notes** (deviations / additions to the plan above):
>
> - `gl()` was switched to emit `{{gl:…}}` placeholders during 1a (instead of baked markup), so
>   `<GlossaryHtml>` and `Popover` bodies are the single expansion points; deleted in 1c.
> - Profile prose fields were **renamed** with a `Key` suffix (`nameKey`, `shortNameKey`,
>   `noteKey`, `payrollBreakdownNoteKey`, `checkboxLabelKey`, `labelKey`, `statePension*Key`,
>   `subnationalNoteKey`, `taxModelNoteKey`) so tsc flagged every consumer. `info*` fields are
>   `InfoRef { key, params?, link? }`; `INFO` uses the same shape (`InfoBtn` resolves via
>   `useInfoContent`). Shared EUR helper copy lives under `countries:eu.…`.
> - Extraction was done with TypeScript-AST codemods (values evaluated, so catalog text is
>   byte-identical to the old strings). `dataSources` keys are `faq:sources.categories.<slug>` and
>   `faq:sources.<countryId|general>.<labelSlug>`.
> - `MsgDescriptor.params` may nest descriptors (e.g. `{{product}} bonus` with a product-name key).
>   Helper: `tMsg(t, descriptor)` or `tMsg(t, key, params?)` (`src/i18n/msg.ts`), `glPlaceholder()`
>   (`src/i18n/glossaryHtml.ts`).
> - Chart-option builders that need product names take a trailing `t` (and their `useMemo` deps
>   include `t`) — Phase 3 should extend this pattern.
> - Label-key maps (`LONGEVITY_MODE_LABELS`, `WITHDRAWAL_*_LABELS`) and `CRISIS_PRESETS`
>   (`labelKey`/`summaryKey`) now hold keys. `ProductConfig.note` (an unused prose copy in
>   persisted state) was removed.
> - New `src/i18n/catalogCoverage.test.ts`: every lib-referenced key resolves in en; no orphaned
>   `countries` / `faq:sources` entries.
> - Namespaces `inputs`, `dashboard`, `charts` were created with the lib-produced keys only;
>   Phases 2–3 extract the component literals into them.
> - MC worker chunk: **185.71 kB → 85.15 kB**. English e2e suite (131 specs) passed unmodified in
>   wording; screenshot spot-check not run.
> - Post-review fixes (2026-10-31): `tk` folded into `tMsg`; glossary components use prefixed keys
>   like everything else; `setUiLanguage` never rejects and, if a load fails (e.g. the uk chunk at
>   boot), resets `uiLanguage` to the language actually rendered; coverage test checks every
>   `{{gl:term}}` in en/uk catalogs names a real `GLOSSARY` term.
> - **Carried into Phase 2:** add `countryName`/`productName`-style helpers (≈12 components repeat
>   `tMsg(t, country.nameKey)` / product name lookups; AssumptionsView and StatePensionSection
>   duplicate the provider/program-label pair), and derive `countryKeys()` in the coverage test
>   from every `*Key` field generically instead of listing them by hand.

## Phase 2 — Ukrainian: chrome, inputs, dashboard ✅ DONE (2026-11-01)

Translate `common`, `inputs`, `dashboard` namespaces (extracting any component-level literals
missed so far — tabs, `document.title`, skip-link (set its text from the catalog in `main.tsx`),
`ConfirmDialog`, reset flow, `NumInput`/`SalaryRow` suffixes (`/mo`·`/yr` → `/міс`·`/рік`),
`RealToggle`, longevity chips, KPI titles/subtitles, GoalSeek card, aria-labels, empty/`—` states,
mobile hero/app bar/section nav/bottom sheet/live sheet/year list).

- Every `aria-label` and `title` attribute in these areas goes through `t()` too — re-run
  `e2e/accessibility.spec.ts`.
- Remove `common`, `inputs`, `dashboard` from `PENDING_NAMESPACES`.

**Done when**: with UK selected, Dashboard + Inputs tabs contain no English (except product names
and original-script terms); parity test green for these namespaces; `npm run ci` green.

> **Phase 2 implementation notes** (landed as 2a = English extraction, 2b = uk catalogs):
>
> - **Scope widened**: the six Dashboard readouts (`PlanSuccessHeadline`, `ModeDeltaReadout`,
>   `BenefitCapGauges`, `LifetimeTotals`, `StrategyComparison`, `WithdrawalModeComparison`) were
>   pulled forward from Phase 3 so the Dashboard is genuinely Ukrainian. Their keys live in
>   `charts`; `uk/charts.json` is **partial** and `charts` stays in `PENDING_NAMESPACES`. The
>   parity test now also checks partial pending catalogs (uk keys ⊆ en, same plurals/vars).
>   Phase 3 completes the rest of `charts`.
> - **Typed namespaces**: components call `useTranslation(['common', '<ns>', …])` and write
>   `ns:`-prefixed keys for non-`common` namespaces (common-first keeps `t` assignable to
>   `tMsg`/`countryText` helpers).
> - **Inline markup** (`<strong>`, `<span class="num">`, a glossary link) → `*Html` keys rendered
>   with `<GlossaryHtml>`; no `<Trans>`.
> - **Helpers** (carried from Phase 1): `src/i18n/countryText.ts` — `countryName`,
>   `productName`, `productShortName`, `statePensionText`. `catalogCoverage.test.ts` derives
>   profile keys generically (every `*Key` / `info*` / `breakdownNote` field).
> - Strings identical across namespaces live once in `common:figures.*` (e.g.
>   `portfolioAtRetirement`, `monthly`); `%` always sits in the template and params carry bare
>   numbers. Phase 3: reuse existing `dashboard:*` keys for the `MobileCanvas` cards (still
>   English) instead of adding mobile duplicates.
> - Skip link text is set in `App`'s title effect (follows language switches), not `main.tsx`.
> - `MOBILE_SECTIONS` holds ids only; labels are `common:mobile.sections.<id>.{label,full}`.
> - English deltas: counts use plural keys, so singulars now read correctly ("1 year",
>   "1 product"); otherwise English output is unchanged (131-spec English e2e suite unmodified
>   except `i18n-switch.spec.ts`, whose post-switch lookups now use the translated aria-labels).
> - Still English in UK mode (by plan): info popovers + glossary (Phase 4), product
>   names/notes, payroll notes and state-pension program labels from country profiles (Phase 5).
> - New spec: `e2e/i18n-uk-dashboard-inputs.spec.ts` (Dashboard, Inputs + reset dialog, mobile
>   chrome; Ukrainian anchors, no former English copy, no raw keys / `{{`, no JS errors).

## Phase 3 — Ukrainian: visuals, charts, mobile charts ✅ DONE (2026-11-01)

Translate the `charts` namespace: `VisualsView` chart cards, ECharts titles/axis
labels/legends/tooltip formatters, `chartVerdicts`/`adequacyMeters` descriptor keys, tornado row
labels + `tornadoLayout`, crisis panel + `CRISIS_PRESETS`, Sankey node labels (`sankeyLayout`
consumers), LifeRoadmap phases, waterfall categories, MC legend/footnotes, all `Mobile*` chart
components, readouts (`*Readout.tsx`, `PlanSuccessHeadline`, `StrategyComparison`,
`WithdrawalModeComparison`, `BenefitCapGauges`, `LifetimeTotals`).

- ECharts option objects are rebuilt on render; `useTranslation` re-renders on language change.
  **Audit every `useMemo` that builds an ECharts option**: add the translated strings (or
  `i18n.language`) to the deps array, else charts keep the old language until another input moves.
- Cyrillic renders fine in ECharts default fonts; verify label truncation/rotation on the tornado
  and Sankey where labels are longest.

**Done when**: Visuals tab + mobile canvas fully Ukrainian; `charts` out of `PENDING_NAMESPACES`;
`npm run ci` green.

> **Phase 3 implementation notes** (landed as 3a = English extraction, 3b = uk catalog):
>
> - Chart-option builders take a trailing `t: ChartT` (`TFunction<['common', 'charts']>`, from
>   `chartOptions/_shared.ts`); every `useMemo` building an option lists `t` in its deps.
>   `e2e/i18n-uk-visuals.spec.ts` renders the Visuals tab in English, switches live, and asserts the
>   memoized compound-wedge legend rebuilt in Ukrainian.
> - ECharts series that formatters branch on carry a stable `id` (`invested`, `salary`, `outer`,
>   `inner`, `median`, `deterministic`); tooltips test `seriesId`, never the translated name. The
>   MC band labels `P05–P95` / `P25–P75` stay as symbols in both languages.
> - Shared copy helpers in `_shared.ts`: `xAxisAge(t)`, `basisLabel` ("today's €"/"future €"),
>   `moneyLabel` ("today's money"/"future €"), `quartilePosition`. Percentile column labels are
>   `charts:shared.percentile.*`.
> - `MobileCanvas` reuses `dashboard:*` keys where its card copy matches the Dashboard and shares
>   `charts:visuals.*` titles with the desktop cards; mobile-only wording lives in `charts:mobile.*`.
> - Catalog-HTML styling hooks: `.visuals-intro li strong` (intro lead-ins) and `.m-sankey-bonus`
>   (mobile Sankey bonus clause) replace former inline JSX styles.
> - Terminology: path → «сценарій» (matching Phase 2's `planSuccess`), pot → «капітал», pp → «в.п.»,
>   SWR / σ / ρ / AR(1) stay as symbols.
> - English deltas: year/path counts use plural keys ("1 year"); otherwise unchanged (133-spec
>   English e2e suite passed; `i18n-uk-dashboard-inputs.spec.ts` now scopes its «Рік за роком»
>   lookup to the section label, since the mobile year-list card title is Ukrainian too).
> - Still English in UK mode (by plan): glossary/info popovers (Phase 4), product names and
>   country-profile text (Phase 5). Label truncation on the tornado/Sankey in Ukrainian
>   is left to the Phase 8 layout pass.

## Phase 4 — Ukrainian: glossary + info popovers ✅ DONE (2026-11-01)

Translate `glossary.json` (~200 terms) and `info.json` (~40 blurbs) into uk.

- Labels follow the terminology convention: generic concepts get the Ukrainian abbreviation where
  one is standard (PIT → ПДФО **only where the text means the generic concept**; country-specific
  usages already use the country's original-script term and stay). σ/ρ/AR(1) stay as symbols with
  Ukrainian `title` text.
- For each term, decide the `href`: uk Wikipedia if substantive, else keep en (uk catalog may carry
  an `href` override — popover host prefers it).
- Popover host + `GlossaryHtml` need no code changes (done in 1a) — this phase is pure content.

**Done when**: `glossary` + `info` out of `PENDING_NAMESPACES`; spot-check popovers in UK mode via
the (extended) `e2e/glossary.spec.ts` companion added in Phase 8; `npm run ci` green.

> **Phase 4 implementation notes**:
>
> - `uk/glossary.json` (216 terms) + `uk/info.json` (27 blurbs) registered in `locales/uk/index.ts`;
>   `glossary`/`info` out of `PENDING_NAMESPACES` (now `countries`, `faq`). No code changes.
> - **No uk `href` overrides** (user decision): every link still points at English Wikipedia, so uk
>   `linkText`s say «(Вікіпедія, англ.)». Localized links are a possible later pass.
> - Labels are nominative, lowercase for common nouns, so `{{gl:term}}` reads mid-sentence; info
>   bodies use `{{gl:term|…}}` where Ukrainian grammar needs another case. Phase 5 copy should do the
>   same. Generic PIT → ПДФО, CPI → ІСЦ, FX → «валютний курс», FI → «фінансова незалежність»;
>   foreign proper nouns keep original-script labels, explained in Ukrainian in `title`.
> - Info bodies quote the on-screen uk control labels (e.g. «Сьогоднішні / Майбутні» for the
>   Real toggle, «Звичний рівень»/«Мінімум»); static prose uses Ukrainian decimal commas.
> - **English source issue flagged, not fixed**: the en `psp`/`npf`/`nsz` titles call the 18%
>   ПДФО refund on НПФ/НСЖ premiums ПСП; in Ukrainian law that is a «податкова знижка» (ПСП is the
>   low-earner relief). uk titles for НПФ/НСЖ say «податкова знижка»; the ПСП entry mirrors en.
> - New spec: `e2e/i18n-uk-popovers.spec.ts` (info popover title/body/link text, inline default +
>   custom glossary labels, stacked glossary popover; no raw keys / `{{`, no JS errors).

## Phase 5 — Ukrainian: country content (11 countries) ✅ DONE (2026-11-07)

Translate `countries.json` uk: names, payroll notes, product names/notes/info bodies, contractor
labels/breakdown notes, state-pension labels. Largest prose volume — split into three
agent-sized chunks, each independently shippable because the fallback is English:

- **5a**: `ua`, `cz`, `pl` (ua first — its НПФ/ОВДП/ФОП copy becomes fully native and should read
  best; cz/pl have the most cross-references to it in user expectations).
- **5b**: `uk`, `us`, `ca`.
- **5c**: `de`, `nl`, `es`, `pt`, `hr` (plus shared `eu`).

Rules: product/wrapper proper nouns stay original (ISA, SIPP, 401(k), TFSA, Riester, paušál, Box
3, PPR…); explain in Ukrainian on first mention within a blurb; monetary examples keep the
country's currency and formatting.

**Done when**: `countries` out of `PENDING_NAMESPACES` (after 5c); switching any country in UK mode
shows no English product content; `npm run ci` green after each chunk.

> **Phase 5 implementation notes**: Three fragment files (`countries-5a/b/c.json`) were deep-merged
> into `uk/countries.json` (en top-level key order; 723 leaf keys, exact parity with en). Registered
> in `locales/uk/index.ts`; fragments deleted. Spec: `e2e/i18n-uk-countries.spec.ts` (Ukrainian
> country names in the select; UA/CZ Inputs payroll + product-note anchors; no raw keys / `{{`).

## Phase 6 — Ukrainian: Assumptions + FAQ + data sources ✅ DONE (2026-11-07)

- **`AssumptionsView.tsx` (421 lines of narrative JSX)**: restructure into data-driven sections —
  each section = `{ titleKey, bodyHtmlKey(s) }` rendered via `GlossaryHtml`, matching the app's
  existing glossary-HTML pipeline (do **not** introduce `<Trans>` with numbered tags — inconsistent
  with the rest of the app and brittle for translators). Country-conditional bullets
  (`subnationalNote`, `taxModelNote`, NL Box 3 …) keep their conditional logic in the component;
  only prose moves. Update `e2e/assumptions-caveats.spec.ts` expectations only if restructuring
  changes the DOM, not the English wording.
- **`FaqView.tsx`**: privacy + Cloudflare sections → `faq` namespace; data-source category titles
  and notes were keyed in 1c — translate them now.
- Translate `assumptions` + `faq` uk catalogs.

**Done when**: both tabs fully Ukrainian in UK mode; `PENDING_NAMESPACES` is empty and the array is
**deleted** from the parity test (any future key mismatch fails CI unconditionally); `npm run ci`
green.

> **Phase 6 implementation notes**: `uk/assumptions.json` + `uk/faq.json` registered alongside
> `countries`. `PENDING_NAMESPACES` deleted from `parity.test.ts` (full en↔uk key-tree parity for
> every namespace). Spec: `e2e/i18n-uk-assumptions-faq.spec.ts` (both tabs; blended-tax glossary
> button; no raw keys / JS errors). English extraction for Assumptions/FAQ was already done before
> this wiring pass.

## Phase 7 — README, meta, dev docs

- `README.md`: mention the bilingual UI; keep the educational-only disclaimer wording in both
  languages (short uk paragraph).
- Root `pension-est/CLAUDE.md` + `open-tasks-2605.md`: note localization exists; add follow-up
  ideas (more locales) as backlog items, not work.
- Verify `pension-app/CLAUDE.md` Localization section (from Phase 0) still matches reality; adjust.

## Phase 8 — hardening & QA gate

1. **uk e2e suite** (all importing `./coverage-fixture`):
   - `e2e/i18n-uk.spec.ts`: boot → switch to UK → assert Ukrainian text on each of the five tabs
     (one anchor string per view), reload persistence, switch back to EN restores English.
   - Extend with: glossary popover shows Ukrainian title; country switch to 🇺🇦 Ukraine in UK mode
     (ФОП flow renders); mobile viewport smoke in UK.
   - **Raw-key/placeholder scan**: in UK mode, on each tab assert the DOM contains no `{{`, no
     `:` -prefixed catalog keys (regex like `\b(common|inputs|dashboard|charts|info|glossary|countries|assumptions|faq):`), catching missed keys and broken interpolation.
2. **Layout pass for text expansion**: run `npm run screenshots:chrome` extended to capture uk
   variants (`docs/screenshots/chrome-uk-*.png`); review KPI tiles, buttons, chart legends, mobile
   nav for overflow; fix CSS (wrapping/min-widths), never by shortening meaning.
3. **Accessibility in uk**: run `e2e/accessibility.spec.ts` with the app switched to UK (add a
   projected variant or a parametrized spec) — translated aria-labels must keep the checks green.
4. **Proofread pass**: a fresh agent reads the app in UK mode tab-by-tab (via Playwright
   screenshots, not ad-hoc probing) and files wording fixes; terminology cross-checked against the
   conventions table.
5. **Bundle check**: confirm uk catalogs are a separate lazy chunk; note sizes in the PR.
6. Full `npm run ci` + `npm run coverage` sanity.

---

## Risks & watch-outs

- **Baked-string regressions**: any new module-level string in `src/lib` or profiles reintroduces
  the freeze bug. The extended ESLint rule + parity test are the guardrails; reviewers should grep
  new PRs for prose in `src/lib`.
- **Memoized ECharts options** not re-keyed on language (Phase 3 audit is mandatory, easy to miss
  one chart).
- **Ukrainian plurals**: forgetting `_few`/`_many` silently falls back — the parity test must
  compare full key sets including plural suffixes.
- **`localStorage` shape**: `uiLanguage` is additive; do not touch `pension-app-state-v2`
  versioning. `merge` must default missing `uiLanguage` to `'en'`.
- **Glossary label context**: some `gl()` call sites pass custom display text — those become
  `{{gl:term|text}}` and the _text_ must be translated in the uk catalog string, not left English.
- **Repo rule**: no `Co-Authored-By` trailers in commits, ever (pension-app CLAUDE.md).

## Suggested agent hand-off order

Phases are sequential except: Phase 2/3/4 can run in parallel once Phase 1 lands; Phase 5a/5b/5c
can run in parallel once 1c lands; Phase 6 needs 1a–1c. Each phase = one branch/PR, `npm run ci`
green before merge.
