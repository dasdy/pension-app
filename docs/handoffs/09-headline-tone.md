# 09: The plan-success headline frames a partial metric as the verdict (P1)

Shared rules: [README.md](README.md). Source: the design-language critique of 2026-11-23. This continues the "Dashboard message contradiction" item in [07](07-ux-perf-misc.md). **Respect the user's decision recorded there:** keep both figures, and word the deterministic line conditionally.

## Status: done (2026-11-23)

- Steps 1–3 and 5 are done. Step 4 (which verdict each platform leads with) was not changed, as required.
- **Copy:** the headline now reads "Your investment pot lasts to age {{age}} in {{pct}}% of {{count}} simulated markets." It adds "Among the paths that run out, the median age is {{depletion}}." when most paths deplete, then "Your {{amount}}/mo state pension is paid for life either way." when the state pension is above 0. It ends with "The figures below assume returns match your assumptions every year." The Visuals/mobile readout dropped "only" in the same way.
- **Pill and copy alignment:** the copy is now tone-neutral at every band, so only `successPillClass` depends on the rate and the two can't drift. The old 0.7 copy threshold is gone. Key choice lives in `planSuccessHeadlineMsg` / `planSuccessReadoutMsg` (`src/lib/chartVerdicts.ts`, unit-tested). The floor clause branches on `picked.state > 0`, not on text.
- **Done in the same change:** the 07 "on track if returns match your assumptions" wording and the 08 SWR path-count copy.
- **Tests:** `chartVerdicts.test.ts`; `e2e/plan-success-headline.spec.ts` (CZ floor clause, zero-pension branch, no "only"/"optimistic", conditional goal-seek line).

## Constraint from the user (2026-11-23)

- **Leave the desktop structure as it is.** This package changes copy, tone and colour only.
- Don't reorder cards, don't move the hero, and don't add new sections without asking.

## Problem (verified in `charts.json:104-107` and a screenshot)

- The first sentence on the desktop dashboard (`PlanSuccessHeadline`) is: "Across 1000 simulated futures your pot lasts to age 80 in **only** 63% of them. The numbers below are **one optimistic scenario**."
- **It leaves out the most reassuring true fact.** In the CZ default, the state pension is 80% of retirement income (21 000 Kč/mo) and continues for life. "Plan success" measures _portfolio_ survival only (see the comment at `PlanSuccessReadout.tsx:57`).
  - An anxious first-time saver reads this as "my retirement fails one time in three".
  - Amortised drawdown also empties the pot at life expectancy by design, which structurally lowers this percentage.
- **The tone and the colour disagree.** The pill is neutral blue-grey (`chartVerdicts.ts:18`: `pill-info` covers 60–85%), but the copy says "only" and "optimistic".
- **Same plan, opposite framing on the two platforms.** Mobile opens on "Will it be enough? 131% covered · workable, room to grow". Desktop opens on "only 63%".

## Fix (copy and colour only)

1. **Rewrite the `verdictPoor*` / `verdict*` strings:**
   - Drop "only" and "one optimistic scenario".
   - Name what is measured, and add the state-pension floor when the country has one, for example: "Your investment pot lasts to age 80 in 63% of 1000 simulated markets. Your 21 000 Kč/mo state pension continues either way."
   - The state-pension amount needs a new param. Format it with `fmt.money` before interpolating; never use i18next number formatting.
   - Countries without a state pension must not get that clause. Branch on data, not on the translated text.
2. **Align the pill colour bands with the copy bands.** One table in `chartVerdicts.ts` should drive both the colour and the wording, so they can't drift apart.
3. **Make the deterministic line conditional.** This implements the decision from 07: "on track if returns match your assumptions".
4. **Desktop versus mobile.** Ask the user before changing which verdict either platform leads with. The critique proposed leading both with the adequacy figure, but that is a structural change and the user has said no structural changes. Wording that makes the two compatible is in scope.
5. Update the `uk` catalog in step (plural forms `_one/_few/_many/_other`) and run `parity.test.ts`.

## Verify

- Write an e2e assertion on the headline text for CZ defaults. Also cover a country with no state pension, if one exists in `COUNTRIES`.
- Run `npm run ci`.

## Suggested skills

- `impeccable` with `clarify`.
- `unslop` and `technical-writing` for the copy.
