import { useEffect, useRef, useId } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useModalDialog } from '../hooks/useModalDialog'

interface ConfirmDialogProps {
  /** When false, nothing is rendered. */
  open: boolean
  /** Bold heading line. */
  title: string
  /** Explanatory body text. */
  message: string
  /** Confirm-button label (defaults to the localized "Confirm"). */
  confirmLabel?: string
  /** Cancel-button label (defaults to the localized "Cancel"). */
  cancelLabel?: string
  /** Style the confirm button as a destructive (red) action. */
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Portaled confirmation modal backed by a native `<dialog>`. Esc and backdrop
 * click cancel; the Cancel button is focused on open.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const { t } = useTranslation()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const skipDismissRef = useRef(false)
  const titleId = useId()
  const messageId = useId()

  useModalDialog(dialogRef, open, onCancel, skipDismissRef)

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()
  }, [open])

  if (!open) return null

  return createPortal(
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={messageId}
    >
      <div className="confirm-card">
        <div id={titleId} className="confirm-title">
          {title}
        </div>
        <div id={messageId} className="confirm-msg">
          {message}
        </div>
        <div className="confirm-actions">
          <button
            ref={cancelRef}
            type="button"
            className="btn ghost"
            onClick={() => dialogRef.current?.close()}
          >
            {cancelLabel ?? t('dialog.cancel')}
          </button>
          <button
            type="button"
            className={`btn${destructive ? ' danger' : ''}`}
            onClick={() => {
              skipDismissRef.current = true
              onConfirm()
              dialogRef.current?.close()
            }}
          >
            {confirmLabel ?? t('dialog.confirm')}
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
