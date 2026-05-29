import { lazy, Suspense, type ReactNode } from 'react'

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
  let body: ReactNode = null
  if (kind === 'assumptions') body = <AssumptionsView />
  else if (kind === 'faq') body = <FaqView />

  return (
    <div className="m-subview" role="dialog" aria-label={TITLES[kind]}>
      <div className="m-subview-bar">
        <button type="button" onClick={onClose} aria-label="Back to dashboard">
          ← Back
        </button>
        <h1 className="m-subview-title">{TITLES[kind]}</h1>
      </div>
      <div className="m-subview-body">
        <Suspense fallback={<div aria-busy="true" style={{ padding: 24 }} />}>{body}</Suspense>
      </div>
    </div>
  )
}
