# 12: Minor polish, dark theme and motion from the design-language critique (P2/P3)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23. The user asked for the full scope ("Everything"), and the **desktop layout structure stays as it is**. These items are independent, so take them individually. Items that would change structure are listed at the end as questions for the user.

## Status (2026-11-23)

- **Done:** in § Copy and consistency, the toggle naming, the "Deterministic" legend rename and the FAQ sources separator. Also 07's mobile sheet button label.
  - Copy now names the money toggle by its on-screen labels: en "today's money / future money" ("today's-money view"), uk "сьогоднішні / майбутні гроші" ("режим сьогоднішніх грошей"). The return fields read "Return (before inflation)" / "Дохідність (до інфляції)". "Nominal" stays where it describes a _rate_ (glossary term, popover text). Guard: `src/i18n/moneyVocabulary.test.ts` fails on "Real toggle", "nominal mode", «Реальні» and similar.
  - The Monte Carlo dashed line is "Expected path" / "Очікувана траєкторія" in the legend, tooltip and subtitles. Prose elsewhere still says "deterministic" for the engine.
  - `.assumptions-source-note` is `display: block`, so each note starts on its own line below its link.
  - The sheet button reads "Expand ↑" at peek and half, and "Collapse ↓" at full. The `mobile.sheet.adjust` key is gone.
  - Test: `e2e/copy-consistency.spec.ts`.
- **Done (later, 2026-11-23):** the reset dialog is centred. `.confirm-dialog` had `width: auto` with the UA's `inset: 0`, so the dialog stretched across the viewport and the card sat at its left edge; it now has `width: min(100%, 392px)`. Test: `e2e/dialog-layering.spec.ts` (centred at 1440×900 and 390×844).
- **Done (later, 2026-11-23):** the mobile product-card unit and the chip fade-edge.
  - The compare-tile monthly inputs (mobile `MobileCanvas` and desktop `DashboardView`) carry `suffix={currency.symbol}`, like every other money `NumInput`.
  - `useScrollEdges(ref)` (`src/hooks/`) sets `data-more-start` / `data-more-end` on a horizontal scroller while content is hidden past that edge. `.scroll-fade` (`mobile.css`) fades only that side, over 36px. It is on `.m-secnav` (replacing its static 14px mask, which only covered the padding) and `.m-sheet-chips`.
  - Test: `e2e/scroll-fade.spec.ts`.
- **Done (later, 2026-11-23):** surfaces, stragglers, motion, jargon and the mobile peek.
  - **Surfaces:** the Dashboard hero and the Visuals intro are plain white cards (the cream gradient is gone), so the cream Plan-success box inside reads as an inset. Every inset is `--bg-2` with no border: the eight chart readouts, `.note-callout`, `.derived-net` (the net-salary ledger) and `.compare-card` (the best tile keeps a 2px sage ring as a selection mark). `.note-callout.is-warn` keeps its amber border as a caution signal.
  - **(done)** **Stragglers:** `p, li, dd { text-wrap: pretty }` (global.css).
  - **Motion:** `TweenNumber` (`src/components/`) counts a figure to its new value (320ms, ease-out cubic) and fades an amber wash behind it. It writes the text straight to the DOM, so a tween costs no re-renders, and the last frame writes the exact value. With `prefers-reduced-motion` it changes instantly with no wash. Used on the desktop hero row (total, from investments, from state, portfolio) and the mobile hero total and chips. `playwright.config.ts` now runs with `reducedMotion: 'reduce'`, so specs that read a figure right after an input never see a mid-tween value; `e2e/value-motion.spec.ts` opts out to test the tween.
  - **Jargon:** visible labels lead in plain language. The inflation checkbox reads "Let inflation vary year to year (±2% a year, persistence 0.5)" instead of "AR(1), σ, ρ"; the tornado row reads "Inflation swings (off / ×2), 5th percentile" with "no swings / swings 4%" sides; the plan-success note says "the "4% rule" (the rule of thumb from the Trinity study)"; the Visuals intro says other charts "follow one expected path". The uk strings match, and two uk strings with mangled punctuation ("…вище. Детерміноване): праворуч. Σ…") are fixed along the way. Left as they are: "Fees (TER)" already leads in plain language; Coast-FIRE has its own info button; AR(1)/σ/ρ stay in the info popovers and Assumptions prose, which are the explanation. No P05–P95 label is left in the UI.
  - **Mobile peek:** at peek the sheet is one row, the chip strip beside "Expand ↑" (about 72px, was 140px; 8.5% of 390×844 instead of 17%). The title and its hint appear at half and full. `--m-peek` lives on `.m-shell`, so the canvas bottom padding matches. Test: `e2e/sheet-peek.spec.ts`.
  - **Plan success on mobile cards:** intended. Mobile shows plan success in the "Bad markets" section (`PlanSuccessReadout`), and the hero leads with adequacy; making either platform lead with the other verdict is the structural question 09 § 4 leaves to the user.
- **Done (later, 2026-11-23):** the dark theme.
  - `tokens.css` has a `:root[data-theme='dark']` block: warm charcoal surfaces (`--bg` #1a1815, `--paper` #221f1b, `--bg-2` #2a2621 for insets), light ink, dim rules and lighter text-safe inks. Accent fills are shared with light. `tokens.contrast.test.ts` checks every ink on every surface in both themes.
  - The store has a persisted global `theme` (`'system' | 'light' | 'dark'`, default system). `hooks/useTheme.ts` resolves it (system follows `prefers-color-scheme` live) and writes `<html data-theme>`; `main.tsx` does it before the first render, so a reload doesn't flash. `ThemeSwitch` (Auto / Light / Dark, icons on desktop next to EN/УКР, labelled in the mobile menu).
  - Charts: `chartOptions/darkTheme.ts` has `chartThemeDark` (axes, legend, tooltip) and `recolorForDark(option)`, which swaps the light ink/muted/hair/terracotta-ink/amber-ink values for dark ones throughout an option, including formatter output. `EChart.tsx` applies both in dark mode, so builders stay theme-unaware; `darkTheme.test.ts` keeps the dark chart colours in sync with tokens.css. The hand-drawn SVG charts already use CSS vars. `accentInk()` lightens on a dark background (the Sankey's product labels).
  - Test: `e2e/dark-theme.spec.ts`.
- **Done (later, 2026-11-23):** the brand name (user's decision: move the country line). The mobile app bar shows the full `app.title` ("Pension Calculator" / «Пенсійний калькулятор», two-line clamp), and `mobile.brand` is gone. The country (flag and name) moved into the hero subtitle (`.m-hero-country`, "per month · in today's Kč · 🇨🇿 Czech Republic"); the menu still has the picker. To fit the Ukrainian name, the app-bar money toggle shows "Today's / Future" without the symbol (`RealToggle compact`, keys `money.todayShort`/`futureShort`); its accessible name keeps "Today's Kč", and the hero line names the currency. Test: `e2e/brand-name.spec.ts`. The 💰 mark is unchanged (still the user's call). **12 is complete.**

## Copy and consistency (P2)

- **(done)** **Toggle naming:** the money toggle says "Today's Kč / Future Kč", but help copy calls it "the Real toggle" (`info.json:8`, verified) and a field says "Return (nominal)". Use one vocabulary everywhere ("today's money / future money"). Update `en` and `uk`.
- **(done)** **Jargon in primary copy:** AR(1), σ, ρ, P05–P95, Coast-FIRE, "Trinity-style", "Deterministic", TER. Overlaps with [07 § Copy and IA](07-ux-perf-misc.md). Each term needs a `{{gl:term}}` entry, or a plain-language lead with the technical term in parentheses. Rename the "Deterministic" legend item to something like "Expected path" (**done**).
- **(done)** **FAQ sources:** link text runs into its description with no space ("…mortality tables**Annual** life tables"). Add a separator or put them on separate lines.
- **(done)** **Brand name:** "Pension Calculator" does not fit the 390px app bar beside the money toggle and menu button (about 100px is free; the full name needs about 145px, and «Пенсійний калькулятор» more), so unifying means a shorter shared name, dropping the country line under the title, or a smaller title. "Pension" on mobile, "Pension Calculator" on desktop. Pick one. The 💰 emoji mark is a brand decision; ask first (already noted in 07).
- **(done)** **Mobile product input cards:** amounts on the mobile dashboard have no "Kč" unit. Add the currency through `fmt` / `CurrencyDef`.

## Surfaces and layering (P3)

- **(done)** **Cream on cream:** cream callouts inside cream-gradient cards on a cream page weaken the edges. The Plan-success box almost disappears inside the hero. The detector's `nested-cards` reports roughly 19 instances on desktop and 17 on mobile; about half are chart and scroll wrappers, which are false positives. The real ones are `.compare-card` and `.derived-net` (bordered tiles inside `section.card`) and the cream insets.
  - Use one inset style: `--bg-2`, no border. Use one card style: white, hairline. Never put a bordered card inside a card.
- **(done)** **Reset dialog:** opens offset to the left over the sidebar instead of centred (seen at 1440×900). Check how `Overlay` modal positioning interacts with the layout's containing block.
- **Stragglers:** the detector found single-word last lines in `dd.kpi-sub` and mobile `p.m-card-sub` / `mc-meta-col li`. Add `text-wrap: pretty` on those paragraphs.

## Motion (P3) (done)

- Only about 6 transitions exist, and values change instantly. That makes the live recompute, the product's core feedback loop, easy to miss.
- **Fix:**
  - Tween the hero total and the KPI values for about 250–400ms with ease-out when inputs change.
  - Add a brief highlight on changed values.
  - Respect `prefers-reduced-motion` by changing instantly.
  - Don't animate chart re-renders beyond ECharts' defaults.
- Suggested skill: `impeccable` with `animate`.

## Dark theme (P3) (done)

- There is no `prefers-color-scheme` or `data-theme` anywhere; the dark-mode screenshots look the same as light.
- Prerequisites:
  - token coverage ([05](05-styling-system-primitives.md))
  - chart colours read from one place ([08](08-chart-truthfulness.md) theme)
  - colour roles settled ([10](10-colour-roles.md))
- **Fix:** add a dark token set (warm charcoal, not pure black, to keep the paper character), a `data-theme` override, and a dark ECharts theme. Extend `tokens.contrast.test.ts` to check both themes.
- Do this last.

## Mobile (P3)

- **(done)** The peek sheet permanently takes about 22% of the 390×844 viewport. Consider a smaller peek detent (`sheetDetent.ts`) that shows two chips.
- **(done)** Chip truncation ("7 produc", "Bad ma") is already listed in 07. Add a fade-edge scroll affordance.
- **(done: intended)** Mobile cards drop the plan-success figure entirely. Decide whether that is intended; it relates to [09](09-headline-tone.md).

## Out of scope: structural (ask the user before doing any of these)

The user chose "leave the desktop structure as it is" on 2026-11-23. The critique also proposed the following. Don't do them unless the user changes that decision.

- A sticky question-led section nav on desktop Visuals and Dashboard, ported from mobile's chips (Enough? / Where it goes / How it grows / Bad markets).
- Hiding advanced product fields (return, fees, withdraw tax) behind a disclosure, and moving AR(1), sequencing and crisis settings to an "Advanced" group.
- Making the Compare-products tiles read-only, so product amounts are editable in two places instead of three.
- A closing "Your biggest lever is X" card that reuses the tornado's top row, so the page doesn't end on a disclaimer.
- Scenario save / compare and plan state in the URL. Tab hash routing is already in 07.

## Verify

Every item: screenshots before and after, e2e where behaviour changes, then `npm run ci`.
