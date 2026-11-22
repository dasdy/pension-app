/**
 * Open overlays, bottom → top. Only the top entry reacts to Escape and Tab, so a popover inside a
 * modal (or a confirm over the menu) never dismisses the layer beneath it as well.
 */
export interface OverlayEntry {
  el: HTMLElement
  modal: boolean
}

const stack: OverlayEntry[] = []

/** Register an open overlay; returns its unregister function. */
export function pushOverlay(entry: OverlayEntry): () => void {
  stack.push(entry)
  return () => {
    const i = stack.indexOf(entry)
    if (i >= 0) stack.splice(i, 1)
  }
}

export function isTopOverlay(entry: OverlayEntry): boolean {
  return stack[stack.length - 1] === entry
}

/**
 * The element of the topmost open modal, or null. A non-modal popover opened while a modal is up
 * must be mounted *inside* it, or the modal's inertness would make the popover unclickable.
 */
export function topModalElement(): HTMLElement | null {
  for (let i = stack.length - 1; i >= 0; i--) {
    const e = stack[i]
    if (e?.modal) return e.el
  }
  return null
}

/** True when `node` sits inside an overlay stacked above `entry` (e.g. a nested popover). */
export function isInsideOverlayAbove(entry: OverlayEntry, node: Node): boolean {
  const i = stack.indexOf(entry)
  return stack.slice(i + 1).some((e) => e.el.contains(node))
}
