import { useEffect, useRef, useId } from 'react'
import { createPortal } from 'react-dom'
import { useFocusTrap } from '../hooks/useFocusTrap'

interface ConfirmDialogProps {
  /** When false, nothing is rendered. */
  open: boolean
  /** Bold heading line. */
  title: string
  /** Explanatory body text. */
  message: string
  /** Confirm-button label (defaults to "Confirm"). */
  confirmLabel?: string
  /** Cancel-button label (defaults to "Cancel"). */
  cancelLabel?: string
  /** Style the confirm button as a destructive (red) action. */
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Minimal portaled confirmation modal: a dimmed full-screen backdrop and a
 * centered card with a title, message, and Cancel/Confirm buttons. Esc and a
 * backdrop click both cancel; the Cancel button is focused on open so the
 * non-destructive choice is the default.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const messageId = useId()

  useFocusTrap(cardRef, open, onCancel)

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  return createPortal(
    <div className="confirm-layer">
      <button
        type="button"
        className="confirm-backdrop-btn"
        onClick={onCancel}
        aria-label="Dismiss dialog"
        tabIndex={-1}
      />
      <div
        ref={cardRef}
        className="confirm-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <div id={titleId} className="confirm-title">
          {title}
        </div>
        <div id={messageId} className="confirm-msg">
          {message}
        </div>
        <div className="confirm-actions">
          <button ref={cancelRef} type="button" className="btn ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn${destructive ? ' danger' : ''}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
