# 04: Pop-ups and dialogs behave inconsistently (P2, accessibility)

> **Done 2026-11-23** (commit `9f4f62a`). `components/overlay/Overlay.tsx` with a shared stack now backs every popover, sheet and dialog. `useModalDialog` and `useFocusTrap` are deleted. `ResultsAnnouncer` is the polite live region, and the depletion callout is no longer `role="alert"`. Spec: `e2e/overlays.spec.ts`.

Shared rules: [README.md](README.md).

## Problem

Pop-ups and sheets look the same but behave in three different ways.

- **Fake modals:** `src/components/Popover.tsx`, `src/components/mobile/MobileMenuSheet.tsx:44` and `src/components/mobile/MobileSubView.tsx:29` render `<dialog open aria-modal="true">` without calling `showModal()`. Screen readers are told the page behind is blocked, but it stays focusable and clickable, and nothing keeps focus inside.
- **Dead hook (verified):** `src/hooks/useFocusTrap.ts` has no callers.
- **Esc handling:** copied by hand in 3 places. `InfoBtn` (`src/components/inputs/InfoBtn.tsx`) ignores it: the review confirmed the popover stays open after Escape, and focus fell to `<body>` after Tab. The glossary popover (`GlossaryPopoverHost.tsx`) does close on Esc, so the two are inconsistent.
- **Correct reference:** `ConfirmDialog.tsx` uses `useModalDialog` with real `showModal()` and focuses Cancel.
- **Persistent alert:** `role="alert"` on the persistent depletion callout makes screen readers announce it on every mount. Use `role="status"`, or announce only on change.
- **No live updates:** there is no `aria-live` region, so screen readers are never told when results update.

## Fix

1. Build one primitive, for example `<Overlay modal={bool}>`, on top of `useModalDialog`.
   - Modal: `showModal()`, close on Esc, return focus to the opener, keep the page behind inert.
   - Non-modal popover: no `aria-modal`, close on Esc and on outside click, return focus.
   - Use it for Popover/InfoBtn, MobileMenuSheet, MobileSubView and the glossary popover host.
2. Delete `useFocusTrap.ts`, unless the new primitive needs it.
3. Add a polite `aria-live` region that summarises the headline result, for example the plan-success percentage and monthly income, and updates when results change. Debounce it.
4. Don't trigger browser `alert()` or `confirm()` dialogs. Agents driving the browser can't get past them.

## Tests

Extend `e2e/glossary.spec.ts`, `e2e/i18n-uk-popovers.spec.ts` and `e2e/accessibility.spec.ts`, or add an `overlays.spec.ts`. For each overlay:

- Esc closes it.
- Focus returns to the opener.
- Tab stays inside a modal.

## Suggested skills

- `impeccable` with `harden`, or `audit` for the accessibility side.
- `codebase-design`: the Overlay interface.
- `tdd`.
