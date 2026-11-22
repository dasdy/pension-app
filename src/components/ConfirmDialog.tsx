import { useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Overlay } from './overlay/Overlay'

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
 * Portaled confirmation modal (`Overlay modal`). Esc and backdrop click cancel; Cancel is focused
 * on open; focus returns to the opener on close.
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
  const cancelRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const messageId = useId()

  if (!open) return null

  return createPortal(
    <Overlay
      modal
      onClose={onCancel}
      className="confirm-dialog"
      ariaLabelledBy={titleId}
      ariaDescribedBy={messageId}
      initialFocusRef={cancelRef}
    >
      <div className="confirm-card">
        <div id={titleId} className="confirm-title">
          {title}
        </div>
        <div id={messageId} className="confirm-msg">
          {message}
        </div>
        <div className="confirm-actions">
          <button ref={cancelRef} type="button" className="btn ghost" onClick={onCancel}>
            {cancelLabel ?? t('dialog.cancel')}
          </button>
          <button
            type="button"
            className={`btn${destructive ? ' danger' : ''}`}
            onClick={onConfirm}
          >
            {confirmLabel ?? t('dialog.confirm')}
          </button>
        </div>
      </div>
    </Overlay>,
    document.body,
  )
}
