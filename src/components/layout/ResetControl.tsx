import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'
import { useAppStore } from '../../store/useAppStore'

/**
 * Reset button + confirmation. Confirming resets the current country's inputs; `UndoToast`
 * then offers to put them back. `onDone` runs after a confirmed reset (the mobile menu closes).
 */
export function ResetControl({
  buttonClassName,
  onDone,
}: {
  buttonClassName?: string
  onDone?: () => void
}) {
  const { t } = useTranslation()
  const reset = useAppStore((s) => s.reset)
  const [confirming, setConfirming] = useState(false)
  return (
    <>
      <button type="button" className={buttonClassName} onClick={() => setConfirming(true)}>
        {t('reset.button')}
      </button>
      <ConfirmDialog
        open={confirming}
        destructive
        title={t('reset.title')}
        message={t('reset.message')}
        confirmLabel={t('reset.button')}
        onConfirm={() => {
          reset()
          setConfirming(false)
          onDone?.()
        }}
        onCancel={() => setConfirming(false)}
      />
    </>
  )
}
