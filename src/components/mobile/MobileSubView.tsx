import { lazy, Suspense, useEffect, useId, useRef, type ReactNode } from 'react'

const AssumptionsView = lazy(() =>
  import('../../views/AssumptionsView').then((m) => ({ default: m.AssumptionsView })),
)
const FaqView = lazy(() => import('../../views/FaqView').then((m) => ({ default: m.FaqView })))

export type MobileSubViewKind = 'assumptions' | 'faq'

const TITLES: Record<MobileSubViewKind, string> = {
  assumptions: 'Assumptions',
  faq: 'FAQ',
}

export function MobileSubView({ kind, onClose }: { kind: MobileSubViewKind; onClose: () => void }) {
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
        <button ref={backRef} type="button" onClick={onClose} aria-label="Back to dashboard">
          ← Back
        </button>
        <h1 id={titleId} className="m-subview-title">
          {TITLES[kind]}
        </h1>
      </div>
      <div className="m-subview-body">
        <Suspense fallback={<div aria-busy="true" style={{ padding: 24 }} />}>{body}</Suspense>
      </div>
    </dialog>
  )
}
