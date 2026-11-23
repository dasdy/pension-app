# 07: Smaller UX, performance, font and IA items (P2/P3)

Shared rules: [README.md](README.md). These are independent items, so take them individually.

**Status (2026-11-23): complete.** Every item is done, decided or moved; tab hash routing was dropped by the user.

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
- Reset has a confirmation but no undo. Consider a toast with "Undo" that restores the previous state. **Done (2026-11-23):** `reset()` keeps the replaced slice in `resetUndo` (UI state, not persisted; a country switch drops it) and `undoReset()` restores it. `UndoToast` (bottom centre on desktop, above the peeking sheet on mobile) shows "Inputs reset to defaults. · Undo" in a polite `<output>` for `NOTICE_MS`, without taking focus. The confirm message now says the reset can be undone. Tests: `useAppStore.test.ts`, `e2e/reset-confirm.spec.ts`.
- **Tabs in the URL hash:** not done (user's decision, 2026-11-23).

## Desktop layout (P3)

- **Scrolling:** desktop uses three independently scrolling columns (`view-col-scroll`), so full-page screenshots and printing come out blank below the fold. Add `@media print` rules at minimum. **Done (2026-11-23):** `@media print` (global.css) hides the top-bar controls, tabs and inputs column and lets the frame and results column flow; cards don't split. Two findings on the way: an A4 page is about 794px wide, so `useIsMobile` swapped in the mobile shell for print (now `MOBILE_QUERY` is `screen and (max-width: 900px)`), and a dark-theme page printed dark (now `useResolvedTheme` resolves to light while printing). Test: `e2e/print.spec.ts`.
- **Hero KPI wrap:** `.kpi-value.big` (36px in a 5-column grid) wraps "26 236 / Kč" onto two lines at 1440px. **Done with [11](11-type-hierarchy.md).**
- **Tornado label:** "Hold contributions flat (vs inflation-linked)" wraps into the bar area. **Done with [08](08-chart-truthfulness.md)** (`.tornado-label` wraps inside its column).

## Copy and IA (P3)

- **Visuals intro:** the card is a 9-bullet methods list before the first chart. Collapse it behind `<details>`. **Done (2026-11-23):** a closed `details.visuals-intro` with the summary "What's on this page, and what the simulations vary". Test: `e2e/copy-ia.spec.ts`.
- **Jargon:** σ, AR(1), ρ, p5/p95, SWR, Coast-FIRE, TER, "±2pp" and Trinity appear in Visuals and CrisisPanel. Make sure each has a `{{gl:term}}` glossary entry, or add a plain-language lead line. **Done with [12](12-polish-minor.md)** (§ Jargon).
- **Mobile sheet button:** the label changes between "Adjust ↑" and "Expand ↑". Pick one. **Done (2026-11-23) with [12](12-polish-minor.md):** "Expand ↑" at peek and half, "Collapse ↓" at full.
- **Mobile plan-chip row:** it overflows ("7 produc…"). **Done (2026-11-23) with [12](12-polish-minor.md):** the row still scrolls, but a fade now marks the clipped edge (`.scroll-fade`), so the cut-off chip reads as "more this way".
- **Mobile section nav:** it has 7 chips. Consider whether that is too many. **Reviewed (2026-11-23), kept at 7:** since 12 the strip fades at its clipped edge (`.scroll-fade`), so the overflow reads as "more this way", and each chip maps to a canvas section; merging sections would be a structural change.
- **InputSection caret:** a literal `›` character. Use an SVG or CSS caret. **Done (2026-11-23):** an empty `span.sec-caret` drawn as a CSS chevron (right when closed, down when open). Test: `e2e/copy-ia.spec.ts`.
- **Brand mark:** a 💰 emoji. This is a brand decision; ask before changing it. **Done (2026-11-23, user's decision: an SVG mark):** `layout/BrandMark.tsx` draws a lifetime curve (saving up to a peak at retirement, then drawing down) in `currentColor`, terracotta in both themes, on desktop, mobile and the favicon. Test: `e2e/brand-name.spec.ts`.

## Suggested skills

- `impeccable` with `optimize`: performance.
- `impeccable` with `clarify` and `distill`: copy, the Visuals intro, jargon.
- `impeccable` with `adapt`: print and responsive.
- `grilling` or `AskUserQuestion`: the dashboard headline decision.
