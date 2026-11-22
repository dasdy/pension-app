import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import {
  isInsideOverlayAbove,
  isTopOverlay,
  pushOverlay,
  topModalElement,
  type OverlayEntry,
} from './overlayStack'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => !el.closest('[inert]') && el.getClientRects().length > 0,
  )
}

interface OverlayProps {
  /**
   * `true`: a native modal `<dialog>` (`showModal()`): the page behind is inert, Tab wraps
   * inside, Esc or a backdrop click closes it.
   * `false`: a non-modal `<dialog popover="manual">` in the top layer: Esc, an outside click,
   * Tab past either end, or a page scroll closes it.
   */
  modal: boolean
  /** Asks the parent to unmount the overlay. Mounted = open. */
  onClose: () => void
  className?: string | undefined
  style?: CSSProperties | undefined
  ariaLabel?: string | undefined
  ariaLabelledBy?: string | undefined
  ariaDescribedBy?: string | undefined
  /** Receives focus on open. Default: first focusable (modal) or the panel itself (popover). */
  initialFocusRef?: RefObject<HTMLElement | null> | undefined
  /**
   * Focus target on close when the element focused at open time is gone (e.g. the menu item that
   * opened a sub-view has unmounted with the menu).
   */
  fallbackFocus?: (() => HTMLElement | null) | undefined
  /** Modal only: whether a click on the `::backdrop` closes it. Default true. */
  closeOnBackdrop?: boolean | undefined
  /** Receives the panel element (for callers that position or measure it). */
  panelRef?: RefObject<HTMLElement | null> | undefined
  children: ReactNode
}

/**
 * The one overlay primitive: InfoBtn/glossary popovers, the mobile menu and sub-views and the
 * confirm dialog are all built on it. Each overlay sits on a shared stack (`overlayStack.ts`), so
 * Esc and Tab only ever act on the topmost one. Focus returns to the opener on close.
 */
export function Overlay({
  modal,
  onClose,
  className,
  style,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  initialFocusRef,
  fallbackFocus,
  closeOnBackdrop = true,
  panelRef,
  children,
}: OverlayProps) {
  const ref = useRef<HTMLDialogElement | null>(null)
  const setRef = (n: HTMLDialogElement | null) => {
    ref.current = n
    if (panelRef) panelRef.current = n
  }
  // Latest callbacks in refs, so the mount effect runs once even when callers pass inline lambdas.
  const onCloseRef = useRef(onClose)
  const fallbackRef = useRef(fallbackFocus)
  useLayoutEffect(() => {
    onCloseRef.current = onClose
    fallbackRef.current = fallbackFocus
  })
  // A popover opened while a modal is up must live inside that modal, or it would be inert.
  const [portalTarget] = useState<HTMLElement>(() =>
    modal ? document.body : (topModalElement() ?? document.body),
  )

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const entry: OverlayEntry = { el, modal }
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const close = () => onCloseRef.current()

    if (modal) {
      if (!el.open) el.showModal()
    } else {
      el.showPopover()
    }
    const unregister = pushOverlay(entry)

    const initial = initialFocusRef?.current ?? (modal ? (focusables(el)[0] ?? el) : el)
    initial.focus({ preventScroll: true })

    const onKeyDown = (e: KeyboardEvent) => {
      if (!isTopOverlay(entry)) return
      if (e.key === 'Escape') {
        // Cancelling the keydown also stops the browser's own dialog close request, so an
        // enclosing modal is not dismissed along with this overlay.
        e.preventDefault()
        e.stopPropagation()
        close()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables(el)
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      const atStart = !first || active === first || active === el
      const atEnd = !last || active === last
      if (modal) {
        if (!first || !last) {
          e.preventDefault()
          return
        }
        if (e.shiftKey && atStart) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && atEnd) {
          e.preventDefault()
          first.focus()
        }
      } else if ((e.shiftKey && atStart) || (!e.shiftKey && atEnd)) {
        // Tabbing out of a popover closes it and returns to the opener, instead of falling through
        // to the end of <body> where the popover is portaled.
        e.preventDefault()
        close()
      }
    }

    const onDocClick = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (modal) {
        if (closeOnBackdrop && target === el && isTopOverlay(entry)) close()
        return
      }
      if (el.contains(target) || isInsideOverlayAbove(entry, target)) return
      close()
    }

    const onScroll = (e: Event) => {
      const target = e.target as Node | null
      if (target && (el.contains(target) || isInsideOverlayAbove(entry, target))) return
      close()
    }

    // Belt and braces for modals: if the browser closes the dialog itself, keep React in sync.
    const onCancel = (e: Event) => e.preventDefault()
    // `close` is dispatched asynchronously: a stale event from a previous mount (StrictMode's
    // mount → unmount → mount) can land after the dialog is open again, so check `open`.
    const onNativeClose = () => {
      if (!el.open) close()
    }

    window.addEventListener('keydown', onKeyDown, true)
    // Bubble phase on purpose: the glossary host's capture-phase `stopPropagation` on a term click
    // keeps a parent popover open while a nested one opens.
    document.addEventListener('click', onDocClick)
    if (modal) {
      el.addEventListener('cancel', onCancel)
      el.addEventListener('close', onNativeClose)
    } else {
      window.addEventListener('scroll', onScroll, true)
      window.addEventListener('resize', close)
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown, true)
      document.removeEventListener('click', onDocClick)
      el.removeEventListener('cancel', onCancel)
      el.removeEventListener('close', onNativeClose)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
      unregister()

      const active = document.activeElement
      const focusWasInside = !active || active === document.body || el.contains(active)
      if (modal && el.open) el.close()
      if (!modal && el.matches(':popover-open')) el.hidePopover()
      if (!focusWasInside) return
      const back = opener?.isConnected ? opener : fallbackRef.current?.()
      back?.focus({ preventScroll: true })
    }
    // Mount-once: `modal`, `closeOnBackdrop` and `initialFocusRef` are fixed for an overlay's life.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const aria = {
    'aria-label': ariaLabelledBy ? undefined : ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
  }

  if (modal) {
    return (
      <dialog ref={setRef} className={className} style={style} {...aria}>
        {children}
      </dialog>
    )
  }

  return createPortal(
    // A non-modal <dialog> shown as a popover (top layer, no `open` attribute, no inertness).
    <dialog
      ref={setRef}
      popover="manual"
      tabIndex={-1}
      className={className}
      style={style}
      {...aria}
    >
      {children}
    </dialog>,
    portalTarget,
  )
}
