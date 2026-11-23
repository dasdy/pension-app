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
- **Open:** jargon in primary copy, the brand name, and every section below except the chip fade.

## Copy and consistency (P2)

- **(done)** **Toggle naming:** the money toggle says "Today's Kč / Future Kč", but help copy calls it "the Real toggle" (`info.json:8`, verified) and a field says "Return (nominal)". Use one vocabulary everywhere ("today's money / future money"). Update `en` and `uk`.
- **Jargon in primary copy:** AR(1), σ, ρ, P05–P95, Coast-FIRE, "Trinity-style", "Deterministic", TER. Overlaps with [07 § Copy and IA](07-ux-perf-misc.md). Each term needs a `{{gl:term}}` entry, or a plain-language lead with the technical term in parentheses. Rename the "Deterministic" legend item to something like "Expected path" (**done**: the legend item is renamed; the jargon part is still open).
- **(done)** **FAQ sources:** link text runs into its description with no space ("…mortality tables**Annual** life tables"). Add a separator or put them on separate lines.
- **Brand name:** "Pension" on mobile, "Pension Calculator" on desktop. Pick one. The 💰 emoji mark is a brand decision; ask first (already noted in 07).
- **(done)** **Mobile product input cards:** amounts on the mobile dashboard have no "Kč" unit. Add the currency through `fmt` / `CurrencyDef`.

## Surfaces and layering (P3)

- **Cream on cream:** cream callouts inside cream-gradient cards on a cream page weaken the edges. The Plan-success box almost disappears inside the hero. The detector's `nested-cards` reports roughly 19 instances on desktop and 17 on mobile; about half are chart and scroll wrappers, which are false positives. The real ones are `.compare-card` and `.derived-net` (bordered tiles inside `section.card`) and the cream insets.
  - Use one inset style: `--bg-2`, no border. Use one card style: white, hairline. Never put a bordered card inside a card.
- **(done)** **Reset dialog:** opens offset to the left over the sidebar instead of centred (seen at 1440×900). Check how `Overlay` modal positioning interacts with the layout's containing block.
- **Stragglers:** the detector found single-word last lines in `dd.kpi-sub` and mobile `p.m-card-sub` / `mc-meta-col li`. Add `text-wrap: pretty` on those paragraphs.

## Motion (P3)

- Only about 6 transitions exist, and values change instantly. That makes the live recompute, the product's core feedback loop, easy to miss.
- **Fix:**
  - Tween the hero total and the KPI values for about 250–400ms with ease-out when inputs change.
  - Add a brief highlight on changed values.
  - Respect `prefers-reduced-motion` by changing instantly.
  - Don't animate chart re-renders beyond ECharts' defaults.
- Suggested skill: `impeccable` with `animate`.

## Dark theme (P3)

- There is no `prefers-color-scheme` or `data-theme` anywhere; the dark-mode screenshots look the same as light.
- Prerequisites:
  - token coverage ([05](05-styling-system-primitives.md))
  - chart colours read from one place ([08](08-chart-truthfulness.md) theme)
  - colour roles settled ([10](10-colour-roles.md))
- **Fix:** add a dark token set (warm charcoal, not pure black, to keep the paper character), a `data-theme` override, and a dark ECharts theme. Extend `tokens.contrast.test.ts` to check both themes.
- Do this last.

## Mobile (P3)

- The peek sheet permanently takes about 22% of the 390×844 viewport. Consider a smaller peek detent (`sheetDetent.ts`) that shows two chips.
- **(done)** Chip truncation ("7 produc", "Bad ma") is already listed in 07. Add a fade-edge scroll affordance.
- Mobile cards drop the plan-success figure entirely. Decide whether that is intended; it relates to [09](09-headline-tone.md).

## Out of scope: structural (ask the user before doing any of these)

The user chose "leave the desktop structure as it is" on 2026-11-23. The critique also proposed the following. Don't do them unless the user changes that decision.

- A sticky question-led section nav on desktop Visuals and Dashboard, ported from mobile's chips (Enough? / Where it goes / How it grows / Bad markets).
- Hiding advanced product fields (return, fees, withdraw tax) behind a disclosure, and moving AR(1), sequencing and crisis settings to an "Advanced" group.
- Making the Compare-products tiles read-only, so product amounts are editable in two places instead of three.
- A closing "Your biggest lever is X" card that reuses the tornado's top row, so the page doesn't end on a disclaimer.
- Scenario save / compare and plan state in the URL. Tab hash routing is already in 07.

## Verify

Every item: screenshots before and after, e2e where behaviour changes, then `npm run ci`.
