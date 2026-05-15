import { RealToggle } from '../inputs/RealToggle'
import { useAppStore } from '../../store/useAppStore'

export function TopBar() {
  const activeTab = useAppStore((s) => s.activeTab)
  const setActiveTab = useAppStore((s) => s.setActiveTab)
  const reset = useAppStore((s) => s.reset)

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            P
          </div>
          <div>
            <div className="brand-title">Czech Pension Calculator</div>
            <div className="brand-sub">Personal retirement projection</div>
          </div>
        </div>
        <div className="topbar-actions">
          <RealToggle />
          <button type="button" className="btn ghost" onClick={reset}>
            Reset defaults
          </button>
        </div>
      </div>
      <nav className="tab-bar" aria-label="Main views">
        <button
          type="button"
          className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'visuals' ? 'active' : ''}`}
          onClick={() => setActiveTab('visuals')}
        >
          Visuals
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'assumptions' ? 'active' : ''}`}
          onClick={() => setActiveTab('assumptions')}
        >
          Assumptions
        </button>
      </nav>
    </header>
  )
}
