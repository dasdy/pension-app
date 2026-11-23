# Handoffs from the 2026-11-22 component and code-style critique

On 2026-11-22, `/impeccable critique` reviewed `src/components/**`, `src/views/**` and `src/styles/*`. Two isolated sub-agents did the work. One reviewed design and code conventions. The other ran `impeccable detect` on the source and on the running app at 1440×900 and 390×844. The score was 22/40 (Acceptable), with 0 P0 and 3 P1 issues.

- Full snapshot: `pension-app/.impeccable/critique/2026-11-22T21-46-57Z__src-components.md`.
- The user stopped before choosing priorities. Packages 01 and 02 were done on 2026-11-22, and 03, 04 and 06 on 2026-11-23. 05 and 07 were finished later on 2026-11-23, so **every package in this round is done**.

Each file is a self-contained work package. Pick one per session.

| File                                                                   | Category                                                                                             | Top severity |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------ |
| [01-chart-logic-forks.md](01-chart-logic-forks.md)                     | Duplicate desktop and mobile chart logic, with a confirmed drift bug (**done**)                      | P1           |
| [02-input-validation.md](02-input-validation.md)                       | NumInput and store validation, error states (**done**)                                               | P1           |
| [03-accessibility-text-contrast.md](03-accessibility-text-contrast.md) | Text size and colour contrast below WCAG AA (**done**)                                               | P1           |
| [04-overlays-dialogs.md](04-overlays-dialogs.md)                       | Popover, sheet and dialog semantics, Esc, focus (**done**)                                           | P2           |
| [05-styling-system-primitives.md](05-styling-system-primitives.md)     | Missing UI primitives, 211 inline styles, thin tokens, breakpoints (**done**)                        | P2           |
| [06-convention-violations.md](06-convention-violations.md)             | Breaches of the `pension-app/CLAUDE.md` rules (number formatting, tokens, memos, strings) (**done**) | P2           |
| [07-ux-perf-misc.md](07-ux-perf-misc.md)                               | Smaller UX, performance, font and IA items (**done**; tab hash routing dropped)                      | P2/P3        |

## Second round: the 2026-11-23 design-language critique

On 2026-11-23, `/impeccable critique` reviewed the whole app (`src`) for its design language and how it feels to use. The method was the same: two isolated sub-agents, and detector scans at 1440×900 and 390×844. The score was 25/40 (Acceptable), with 0 P0 and 3 P1 issues.

- Full snapshot: `pension-app/.impeccable/critique/2026-11-23T06-33-45Z__src.md`.
- **The user's decisions (2026-11-23):**
  - Scope: **everything**.
  - **Desktop layout structure stays as it is.** No narrative rework and no new navigation. Each structural proposal sits in 12 under "Out of scope", awaiting the user's decision.
  - Colour: **split the roles**. Terracotta stays the brand and action colour, and "worse/risk" gets its own token.
  - The user did not choose an order. The suggested order is 08 → 11 → 09 → 10 → 12, with dark theme last.
- **Status:** 09 was done on 2026-11-23, together with the 07 "on track" wording and 08's SWR path-count copy (§ Path-count copy, fix step 6). Later on 2026-11-23, 08's chart theme, legend colours, distinct product accents and wedge drawdown clip were done (see 08 § Status). Still later on 2026-11-23, 08's tornado labels and 10's tornado cue that doesn't rely on colour were done. After that, 08's Sankey labels and dual axis were done, so **08 is complete** (its follow-up, Sankey text below 12px, was done later the same day). Then 11's fonts and hero figure were done (see 11 § Status), followed by all of 10: the `--risk` token, the role re-mapping, `accent-color` and glossary links in the mono payroll ledger, so **10 is complete** (see 10 § Status). Then, in 12, the copy-consistency items were done: toggle naming, the "Expected path" legend and the FAQ source separator, plus 07's mobile sheet button (see 12 § Status). Then 12's reset dialog centring, with 05's z-index scale. Then 12's compare-tile currency unit and the fade-edge on the mobile chip strips (with 07's plan-chip overflow). Then the rest of 11: the type scale, mono spacing and headings, so **11 is complete**. Then the rest of 12 except the brand name: surfaces, stragglers, motion, jargon, the one-row mobile peek, and the dark theme. Then 12's brand name (the country line moved into the mobile hero), so **12 is complete**. Finally 08's Sankey follow-up (text renders at 12px; narrow cards get the stacked layout) and the rest of round one (05, 07), so **all handoffs are done**. The only open items are the structural proposals in 12 § Out of scope, which wait on the user.

| File                                                 | Category                                                                                                  | Top severity |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------ |
| [08-chart-truthfulness.md](08-chart-truthfulness.md) | Legends in default ECharts colours, Sankey and tornado label collisions, duplicate product hue (**done**) | P1           |
| [09-headline-tone.md](09-headline-tone.md)           | "only 63%… optimistic" headline omits the state pension (copy and colour only) (**done**)                 | P1           |
| [10-colour-roles.md](10-colour-roles.md)             | Red carries five meanings. Split into brand / risk, `accent-color`, tornado non-colour cue (**done**)     | P2           |
| [11-type-hierarchy.md](11-type-hierarchy.md)         | Cyrillic/latin-ext fonts, type scale, hero number wraps, mono spacing (**done**)                          | P1           |
| [12-polish-minor.md](12-polish-minor.md)             | Copy consistency, layering, motion, dark theme, mobile items (**done**)                                   | P2/P3        |

Overlaps with round one: 11 supersedes [07 § Fonts](07-ux-perf-misc.md) and the hero-wrap item, and takes over the type half of [05 § Tokens](05-styling-system-primitives.md). 09 builds on the user's headline decision recorded in 07. Check package status before you start one.

## Rules for every package

- Read `pension-app/CLAUDE.md` first. It is authoritative. Run all `npm` commands from `pension-app/`.
- **Commits in this repo must never carry a `Co-Authored-By` or similar co-author trailer.** That rule is in `pension-app/CLAUDE.md` and overrides any harness default.
- Verify UI behaviour with a Playwright spec under `e2e/`, importing `{ test, expect }` from `./coverage-fixture`. Don't probe the dev server with curl or temporary scripts.
- Run `npm run ci` before calling a change done.
- Check `open-tasks-2605.md` (repo root) before you start. At the time of the critique, none of these issues was listed there. When you finish an item, consider adding it and marking it `✅ … DONE (date)`.
- `file:line` references come from the review on 2026-11-22. Lines may have shifted, so re-grep before editing. References marked **(verified)** were checked against the source by the parent session. The rest come from the sub-agent reports.
- No PRODUCT.md or DESIGN.md exists. For visual work, the existing code is the design authority (Operate mode). Running `/impeccable init` or `/impeccable document` first is optional.
