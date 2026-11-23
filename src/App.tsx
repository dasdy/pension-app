import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { TopBar } from './components/layout/TopBar'
import { GlossaryOpenProvider } from './components/GlossaryOpenProvider'
import { GlossaryPopoverHost } from './components/GlossaryPopoverHost'
import { UndoToast } from './components/UndoToast'
import { DashboardView } from './views/DashboardView'
import { MobileLiveSheetView } from './views/MobileLiveSheetView'
import { useIsMobile } from './hooks/useIsMobile'
import { applyTheme, useResolvedTheme } from './hooks/useTheme'
import { useAppStore } from './store/useAppStore'

const VisualsView = lazy(() =>
  import('./views/VisualsView').then((m) => ({ default: m.VisualsView })),
)
const AssumptionsView = lazy(() =>
  import('./views/AssumptionsView').then((m) => ({ default: m.AssumptionsView })),
)
const FaqView = lazy(() => import('./views/FaqView').then((m) => ({ default: m.FaqView })))
const InputsView = lazy(() => import('./views/InputsView').then((m) => ({ default: m.InputsView })))

function AppContent() {
  const activeTab = useAppStore((s) => s.activeTab)
  const isMobile = useIsMobile()
  const { t } = useTranslation()
  const theme = useResolvedTheme()

  useLayoutEffect(() => applyTheme(theme), [theme])

  useEffect(() => {
    const appTitle = t('app.title')
    document.title = isMobile ? appTitle : `${t(`tabs.${activeTab}`)} · ${appTitle}`
    // The skip link lives in index.html (outside React), so its text follows the language here.
    const skipLink = document.querySelector('.skip-link')
    if (skipLink) skipLink.textContent = t('skipLink')
  }, [activeTab, isMobile, t])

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
      <UndoToast />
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
