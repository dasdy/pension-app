# 07: Smaller UX, performance, font and IA items (P2/P3)

Shared rules: [README.md](README.md). These are independent items, so take them individually.

## Fonts (P2, verified)

> **Moved to [11-type-hierarchy.md](11-type-hierarchy.md)** (2026-11-23, now P1). Do it there. This section is kept for history only. The Hero KPI wrap item below moved too.

- `src/main.tsx:3-9` imports only the `@fontsource/{inter,jetbrains-mono}/latin-*.css` subsets.
- As a result, Czech ř/ů, Polish and Croatian diacritics, and the whole Ukrainian UI fall back to system-ui glyphs, letter by letter.
- The `latin-ext` and `cyrillic` subset files are already in `node_modules`. Import them, and check the bundle size.
- Nobody has checked this visually. Render the Ukrainian UI before and after to confirm.

## Performance (P2)

- `SensitivityTornado` and `MobileTornado` each re-run about 10 full `calc.summary` simulations on every render, with no memo. Fix this with the shared helper in [01](01-chart-logic-forks.md), memoized on the picked app state. **Done with 01 (2026-11-22).**
- MobileCanvas builds its chart options without a memo and subscribes to the whole store. See [06 §D](06-convention-violations.md). **Done with 06 (2026-11-23).**
- If needed, use `impeccable` with `optimize` and the React profiler.

## Dashboard message contradiction (P2, product decision; ask the user)

- The first screen shows "Plan success 63%" (Monte Carlo) next to "0 Kč/mo ✓ reachable · you're already on track" (deterministic). The user has to reconcile the two at the most important moment.
- The deterministic headline sits below the Monte Carlo lower quartile.
- Options:
  - Lead with the Monte Carlo median.
  - Word the deterministic line conditionally.
  - Visually connect the two.
- **Decision (user, 2026-11-23): word the deterministic line conditionally.** Keep both figures, and phrase the deterministic line as holding only if returns match the assumptions (for example "on track if returns match your assumptions"), so it doesn't contradict the Monte Carlo odds. **Done (2026-11-23) with [09](09-headline-tone.md):** `goalSeek.onTrack` now reads "now … /mo · on track if returns match your assumptions".

## Navigation and state (P2/P3)

- Tabs live only in the store, so there's no URL, the back button does nothing, and nothing can be bookmarked.
- One option is to sync `activeTab` to the URL hash, plus optionally a shareable encoded scenario. Note that `partialize` controls what is persisted.
- Reset has a confirmation but no undo. Consider a toast with "Undo" that restores the previous state.

## Desktop layout (P3)

- **Scrolling:** desktop uses three independently scrolling columns (`view-col-scroll`), so full-page screenshots and printing come out blank below the fold. Add `@media print` rules at minimum.
- **Hero KPI wrap:** `.kpi-value.big` (36px in a 5-column grid) wraps "26 236 / Kč" onto two lines at 1440px.
- **Tornado label:** "Hold contributions flat (vs inflation-linked)" wraps into the bar area.

## Copy and IA (P3)

- **Visuals intro:** the card is a 9-bullet methods list before the first chart. Collapse it behind `<details>`.
- **Jargon:** σ, AR(1), ρ, p5/p95, SWR, Coast-FIRE, TER, "±2pp" and Trinity appear in Visuals and CrisisPanel. Make sure each has a `{{gl:term}}` glossary entry, or add a plain-language lead line.
- **Mobile sheet button:** the label changes between "Adjust ↑" and "Expand ↑". Pick one. **Done (2026-11-23) with [12](12-polish-minor.md):** "Expand ↑" at peek and half, "Collapse ↓" at full.
- **Mobile plan-chip row:** it overflows ("7 produc…"). **Done (2026-11-23) with [12](12-polish-minor.md):** the row still scrolls, but a fade now marks the clipped edge (`.scroll-fade`), so the cut-off chip reads as "more this way".
- **Mobile section nav:** it has 7 chips. Consider whether that is too many.
- **InputSection caret:** a literal `›` character. Use an SVG or CSS caret.
- **Brand mark:** a 💰 emoji. This is a brand decision; ask before changing it.

## Suggested skills

- `impeccable` with `optimize`: performance.
- `impeccable` with `clarify` and `distill`: copy, the Visuals intro, jargon.
- `impeccable` with `adapt`: print and responsive.
- `grilling` or `AskUserQuestion`: the dashboard headline decision.
