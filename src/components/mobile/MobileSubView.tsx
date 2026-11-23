import { lazy, Suspense, useId, useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Overlay } from '../overlay/Overlay'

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

  return (
    // Full-screen modal. The menu item that opened it unmounted with the menu, so focus returns
    // to the app-bar menu button.
    <Overlay
      modal
      onClose={onClose}
      className="m-subview"
      ariaLabelledBy={titleId}
      initialFocusRef={backRef}
      closeOnBackdrop={false}
      fallbackFocus={() => document.querySelector<HTMLElement>('.m-menu-btn')}
    >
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
        <Suspense fallback={<div aria-busy="true" className="m-subview-loading" />}>
          {body}
        </Suspense>
      </div>
    </Overlay>
  )
}
