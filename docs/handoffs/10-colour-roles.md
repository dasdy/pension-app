# 10: Split the colour roles so red means one thing (P2)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23.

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
