import { useEffect } from 'react'
import { TopBar } from './components/layout/TopBar'
import { AssumptionsView } from './views/AssumptionsView'
import { DashboardView } from './views/DashboardView'
import { FaqView } from './views/FaqView'
import { VisualsView } from './views/VisualsView'
import { useAppStore } from './store/useAppStore'

const TAB_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  visuals: 'Visuals',
  assumptions: 'Assumptions',
  faq: 'FAQ',
}

export default function App() {
  const activeTab = useAppStore((s) => s.activeTab)

  useEffect(() => {
    const label = TAB_TITLES[activeTab] ?? 'Pension Calculator'
    document.title = `${label} · Pension Calculator`
  }, [activeTab])

  return (
    <div className="app-frame">
      <TopBar />
      <div className="app-main">
        {activeTab === 'dashboard' && <DashboardView />}
        {activeTab === 'visuals' && <VisualsView />}
        {activeTab === 'assumptions' && <AssumptionsView />}
        {activeTab === 'faq' && <FaqView />}
      </div>
    </div>
  )
}
