import { lazy, Suspense, useEffect } from 'react'
import { TopBar } from './components/layout/TopBar'
import { GlossaryOpenProvider } from './components/GlossaryOpenProvider'
import { GlossaryPopoverHost } from './components/GlossaryPopoverHost'
import { DashboardView } from './views/DashboardView'
import { MobileLiveSheetView } from './views/MobileLiveSheetView'
import { useIsMobile } from './hooks/useIsMobile'
import { useAppStore } from './store/useAppStore'

const VisualsView = lazy(() =>
  import('./views/VisualsView').then((m) => ({ default: m.VisualsView })),
)
const AssumptionsView = lazy(() =>
  import('./views/AssumptionsView').then((m) => ({ default: m.AssumptionsView })),
)
const FaqView = lazy(() => import('./views/FaqView').then((m) => ({ default: m.FaqView })))
const InputsView = lazy(() => import('./views/InputsView').then((m) => ({ default: m.InputsView })))

const TAB_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  inputs: 'Input',
  visuals: 'Visuals',
  assumptions: 'Assumptions',
  faq: 'FAQ',
}

function AppContent() {
  const activeTab = useAppStore((s) => s.activeTab)
  const isMobile = useIsMobile()

  useEffect(() => {
    if (isMobile) {
      document.title = 'Pension Calculator'
      return
    }
    const label = TAB_TITLES[activeTab] ?? 'Pension Calculator'
    document.title = `${label} · Pension Calculator`
  }, [activeTab, isMobile])

  if (isMobile) {
    return <MobileLiveSheetView />
  }

  return (
    <div className="app-frame">
      <TopBar />
      <div className="app-main">
        {activeTab === 'dashboard' && <DashboardView />}
        <Suspense fallback={<div className="view-wrap" aria-busy="true" />}>
          {activeTab === 'inputs' && <InputsView />}
          {activeTab === 'visuals' && <VisualsView />}
          {activeTab === 'assumptions' && <AssumptionsView />}
          {activeTab === 'faq' && <FaqView />}
        </Suspense>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <GlossaryOpenProvider>
      <AppContent />
      <GlossaryPopoverHost />
    </GlossaryOpenProvider>
  )
}
