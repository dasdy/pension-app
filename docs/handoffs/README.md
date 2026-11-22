# Handoffs from the 2026-11-22 component and code-style critique

On 2026-11-22, `/impeccable critique` reviewed `src/components/**`, `src/views/**` and `src/styles/*`. Two isolated sub-agents did the work. One reviewed design and code conventions. The other ran `impeccable detect` on the source and on the running app at 1440×900 and 390×844. The score was 22/40 (Acceptable), with 0 P0 and 3 P1 issues.

- Full snapshot: `pension-app/.impeccable/critique/2026-11-22T21-46-57Z__src-components.md`.
- The user stopped before choosing priorities. Packages 01 and 02 were done on 2026-11-22, and 03, 04 and 06 on 2026-11-23. Packages 05 and 07 are open.

Each file is a self-contained work package. Pick one per session.

| File                                                                   | Category                                                                                             | Top severity |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------ |
| [01-chart-logic-forks.md](01-chart-logic-forks.md)                     | Duplicate desktop and mobile chart logic, with a confirmed drift bug (**done**)                      | P1           |
| [02-input-validation.md](02-input-validation.md)                       | NumInput and store validation, error states (**done**)                                               | P1           |
| [03-accessibility-text-contrast.md](03-accessibility-text-contrast.md) | Text size and colour contrast below WCAG AA (**done**)                                               | P1           |
| [04-overlays-dialogs.md](04-overlays-dialogs.md)                       | Popover, sheet and dialog semantics, Esc, focus (**done**)                                           | P2           |
| [05-styling-system-primitives.md](05-styling-system-primitives.md)     | Missing UI primitives, 211 inline styles, thin tokens, breakpoints                                   | P2           |
| [06-convention-violations.md](06-convention-violations.md)             | Breaches of the `pension-app/CLAUDE.md` rules (number formatting, tokens, memos, strings) (**done**) | P2           |
| [07-ux-perf-misc.md](07-ux-perf-misc.md)                               | Smaller UX, performance, font and IA items                                                           | P2/P3        |

## Rules for every package

- Read `pension-app/CLAUDE.md` first. It is authoritative. Run all `npm` commands from `pension-app/`.
- **Commits in this repo must never carry a `Co-Authored-By` or similar co-author trailer.** That rule is in `pension-app/CLAUDE.md` and overrides any harness default.
- Verify UI behaviour with a Playwright spec under `e2e/`, importing `{ test, expect }` from `./coverage-fixture`. Don't probe the dev server with curl or temporary scripts.
- Run `npm run ci` before calling a change done.
- Check `open-tasks-2605.md` (repo root) before you start. At the time of the critique, none of these issues was listed there. When you finish an item, consider adding it and marking it `✅ … DONE (date)`.
- `file:line` references come from the review on 2026-11-22. Lines may have shifted, so re-grep before editing. References marked **(verified)** were checked against the source by the parent session. The rest come from the sub-agent reports.
- No PRODUCT.md or DESIGN.md exists. For visual work, the existing code is the design authority (Operate mode). Running `/impeccable init` or `/impeccable document` first is optional.
