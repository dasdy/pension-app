import { TopBar } from './components/layout/TopBar'
import { AssumptionsView } from './views/AssumptionsView'
import { DashboardView } from './views/DashboardView'
import { FaqView } from './views/FaqView'
import { VisualsView } from './views/VisualsView'
import { useAppStore } from './store/useAppStore'

export default function App() {
  const activeTab = useAppStore((s) => s.activeTab)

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
