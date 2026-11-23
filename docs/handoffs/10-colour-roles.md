# 10: Split the colour roles so red means one thing (P2)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23.

## Status (2026-11-23)

- **Done:** the tornado half of step 5 (a cue that doesn't rely on colour), done together with [08](08-chart-truthfulness.md) step 4.
  - Bars on both layouts carry `data-sign="pos|neg"` (from `tornadoSign()` in `tornadoFormat.ts`) and the shared `.tornado-fill` class. Their colour now lives only in `global.css`. A `neg` bar is terracotta with a diagonal hatch in `--paper`.
  - Every value already had a `+`/`−` sign. The desktop now has the same "← worse · baseline · better →" axis caption as mobile.
  - `tornadoBarColor()` is gone. For step 2's "Tornado worse → `--risk`", change `background-color` in the `.tornado-fill[data-sign='neg']` rule in `global.css`. `tornadoTextColor()` (the mobile delta text) still uses `--terracotta-ink` and moves to `--risk-ink`.
- **Done (2026-11-23, later):** steps 1, 2 and 4.
  - `--warn` / `--warn-ink` are renamed to **`--risk: #b4344d` / `--risk-ink: #962a40`**: a crimson kept clear of the terracotta brand and product accent (`#c8553d`). `chartColors.risk` mirrors it. `--warn-1` / `--warn-2` (the amber caution callout) are unchanged. Every former `--warn` use (invalid input, `.pill-bad`, plan conflict, goal-seek unreachable, the unmet-subsidy gauge, the waterfall tax bar) now reads `--risk`. The hard-coded `#c0392b` (deficit KPI, `.btn.danger`) and `#c14e26` (adequacy meters, now `var(--…)` token refs) are gone.
  - Re-mapped: the invest KPI dot and amount and the rate-slider dot → sage; the drawdown phase (desktop LifeRoadmap band and label, mobile roadmap leg and rail, mobile year-list bars) → slate `--blue` / `--blue-ink`; the crisis box → `--hair-2` dashed border on `--bg`, ink title; tornado worse bars and mobile delta text → `--risk` / `--risk-ink`; the ending-balance histogram's first bin → `chartColors.risk`.
  - Kept terracotta (brand/action or product identity): focus rings, tabs, buttons, the crisis on/off switch, the retirement milestone and markLine, the compound-wedge contributions area, the income-waterfall gross/net bars, and product accents.
  - `:root { accent-color: var(--terracotta) }` for native checkboxes, radios and ranges.
  - Test: `e2e/colour-roles.spec.ts`.
- **Done (2026-11-23, last):** step 3. In the mono payroll ledger (`.derived-breakdown`), glossary terms are Inter, in `--ink`, with a solid 1px `--terracotta` underline (2px on hover). The figures stay mono. Glossary links elsewhere are unchanged. The crisis panel shows no loss figures of its own, so step 2's "`--risk-ink` only for the loss figures" had nothing to apply to. **10 is complete.**

## Decision (user, 2026-11-23): split the roles

- **Keep terracotta as the brand and action colour.**
- Give "worse / risk" its own colour.
- Stop painting neutral or positive things red.

Don't move the primary accent to slate or sage; the user didn't choose that option. Don't change the palette's character either. Cream paper, terracotta, sage and slate stay.

## Problem

Terracotta / `--warn` red currently carries five or more meanings at once:

| Use                                                                       | Where (re-grep)                       | Meaning it should carry                                                                                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Active tab underline, focus ring, primary buttons                         | `global.css` tabs and buttons         | brand / action ✔ keep                                                                                                                                      |
| Glossary links (`.glossary-link`, `--terracotta-link`, `global.css:1712`) | everywhere                            | link. Fine as terracotta, but in the mono net-salary breakdown the dotted-underlined red terms read like spell-check errors (seen on `sociální pojištění`) |
| "INVEST 4 080 Kč/mo" on the Input tab                                     | Investment-rate section               | positive / neutral, so **not** red                                                                                                                         |
| Drawdown phase on the life roadmap and charts                             | LifeRoadmap, chart phase bands        | neutral life stage, so **not** red                                                                                                                         |
| "What if a crisis hits?" box (red dashed border, red title)               | `CrisisPanel`                         | hypothetical. Use a calm, neutral treatment and keep red for the actual damage numbers                                                                     |
| Tornado "worse" bars (red/green)                                          | `SensitivityTornado`, `MobileTornado` | risk / worse. Gets the new dedicated token                                                                                                                 |
| DIP product accent (`#c...` red-orange)                                   | `cz.ts`                               | product identity. Make sure it doesn't collide with the risk colour                                                                                        |

**Other colour issues:**

- **Native checkboxes and radios are OS blue.** There is no `accent-color` anywhere in `src/styles` (verified by grep), so they clash with the terracotta focus ring. Set `accent-color` once on `:root` or on inputs.
- **The tornado uses red and green for worse and better.** `TornadoSrTable` covers screen-reader users, but sighted colour-blind users lose the meaning. Add a non-colour cue: a sign prefix on the values, direction labels on the axis ("worse ← → better"), or a pattern on one side.

## Fix

1. **Tokens** in `tokens.css`, with mirrors in `chartColors` (`chartOptions/_shared.ts`):
   - `--risk` (fill) and `--risk-ink` (text, ≥ 4.5:1, added to `tokens.contrast.test.ts`)
   - optionally `--gain` / `--gain-ink`
   - Keep `--terracotta` for brand and action.
2. **Re-map the uses in the table:**
   - Invest amounts → ink or sage.
   - Drawdown phase → slate / neutral.
   - Crisis box → neutral border, `--risk-ink` only for the loss figures.
   - Tornado worse → `--risk`.
3. **Glossary links in mono breakdown blocks:** use sans, a solid hairline underline, and ink colour with a terracotta underline. This keeps the affordance without the error look.
4. **`accent-color`** for native form controls.
5. **A non-colour cue on the tornado** (desktop and mobile).

## Verify

- Run `tokens.contrast.test.ts` and `typeFloor.test.ts`.
- Take before/after screenshots of the Dashboard, Input, Visuals and the mobile canvas.
- Run `npm run ci`.

## Suggested skills

- `impeccable` with `colorize`, using the role-split brief above. It is a role audit, not "add more colour".
- `dataviz` for the tornado's diverging colours.
