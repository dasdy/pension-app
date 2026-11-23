import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { NOTICE_MS } from '../hooks/useTransientNotice'
import { useAppStore } from '../store/useAppStore'

/**
 * "Inputs reset · Undo" after a confirmed reset (handoff 07 § Navigation and state). The status
 * region is always mounted so the message is announced; the toast hides after `NOTICE_MS` and
 * drops the undo snapshot. It never takes focus.
 */
export function UndoToast() {
  const { t } = useTranslation()
  const pending = useAppStore((s) => s.resetUndo !== null)
  const undoReset = useAppStore((s) => s.undoReset)
  const dismiss = useAppStore((s) => s.dismissResetUndo)

  useEffect(() => {
    if (!pending) return
    const timer = setTimeout(dismiss, NOTICE_MS)
    return () => clearTimeout(timer)
  }, [pending, dismiss])

  return (
    <output className="undo-toast-region">
      {pending && (
        <div className="undo-toast">
          <span>{t('reset.done')}</span>
          <button type="button" className="undo-toast-btn" onClick={undoReset}>
            {t('reset.undo')}
          </button>
        </div>
      )}
    </output>
  )
}
