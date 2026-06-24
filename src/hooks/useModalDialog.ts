import { useEffect, type RefObject } from 'react'

/**
 * Syncs a controlled `open` flag with `showModal()` / `close()`. When
 * `onDismiss` is set, native dismiss (Escape / backdrop) invokes it; pass
 * `skipDismiss` when closing after a confirm action so `onDismiss` is skipped.
 */
export function useModalDialog(
  ref: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onDismiss?: () => void,
  skipDismissRef?: RefObject<boolean>,
) {
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, ref])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog || !onDismiss) return

    const onDialogClose = () => {
      if (skipDismissRef?.current) {
        skipDismissRef.current = false
        return
      }
      onDismiss()
    }
    dialog.addEventListener('close', onDialogClose)
    return () => dialog.removeEventListener('close', onDialogClose)
  }, [ref, onDismiss, skipDismissRef])
}
