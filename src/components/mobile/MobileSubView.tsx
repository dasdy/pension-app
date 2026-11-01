import { lazy, Suspense, useEffect, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

const AssumptionsView = lazy(() =>
  import('../../views/AssumptionsView').then((m) => ({ default: m.AssumptionsView })),
)
const FaqView = lazy(() => import('../../views/FaqView').then((m) => ({ default: m.FaqView })))

export type MobileSubViewKind = 'assumptions' | 'faq'

export function MobileSubView({ kind, onClose }: { kind: MobileSubViewKind; onClose: () => void }) {
  const { t } = useTranslation()
  const backRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  let body: ReactNode = null
  if (kind === 'assumptions') body = <AssumptionsView embed />
  else if (kind === 'faq') body = <FaqView embed />

  useEffect(() => {
    backRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <dialog open className="m-subview" aria-modal="true" aria-labelledby={titleId}>
      <div className="m-subview-bar">
        <button
          ref={backRef}
          type="button"
          onClick={onClose}
          aria-label={t('mobile.subView.backAria')}
        >
          {t('mobile.subView.back')}
        </button>
        <h1 id={titleId} className="m-subview-title">
          {t(`tabs.${kind}`)}
        </h1>
      </div>
      <div className="m-subview-body">
        <Suspense fallback={<div aria-busy="true" style={{ padding: 24 }} />}>{body}</Suspense>
      </div>
    </dialog>
  )
}
