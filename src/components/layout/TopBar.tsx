import { useState } from 'react'
import { RealToggle } from '../inputs/RealToggle'
import { ConfirmDialog } from '../ConfirmDialog'
import { COUNTRIES } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'

export function TopBar() {
  const activeTab = useAppStore((s) => s.activeTab)
  const setActiveTab = useAppStore((s) => s.setActiveTab)
  const reset = useAppStore((s) => s.reset)
  const countryId = useAppStore((s) => s.countryId)
  const setCountry = useAppStore((s) => s.setCountry)
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <header className="topbar">
      <div className="topbar-row">
        <div className="brand">
          <div className="brand-mark" aria-hidden>
            💰
          </div>
          <div>
            <p className="brand-title">Pension Calculator</p>
          </div>
        </div>
        <div className="topbar-actions">
          <label className="country-picker" aria-label="Country">
            <select value={countryId} onChange={(e) => setCountry(e.target.value)}>
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag ? `${c.flag} ` : ''}
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <RealToggle />
          <button type="button" className="btn ghost" onClick={() => setConfirmReset(true)}>
            Reset
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={confirmReset}
        destructive
        title="Reset all inputs?"
        message="This clears your saved values for this country and can't be undone."
        confirmLabel="Reset"
        onConfirm={() => {
          reset()
          setConfirmReset(false)
        }}
        onCancel={() => setConfirmReset(false)}
      />
      <nav className="tab-bar" aria-label="Main views">
        <button
          type="button"
          className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          aria-current={activeTab === 'dashboard' ? 'page' : undefined}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'inputs' ? 'active' : ''}`}
          aria-current={activeTab === 'inputs' ? 'page' : undefined}
          onClick={() => setActiveTab('inputs')}
        >
          Input
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'visuals' ? 'active' : ''}`}
          aria-current={activeTab === 'visuals' ? 'page' : undefined}
          onClick={() => setActiveTab('visuals')}
        >
          Visuals
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'assumptions' ? 'active' : ''}`}
          aria-current={activeTab === 'assumptions' ? 'page' : undefined}
          onClick={() => setActiveTab('assumptions')}
        >
          Assumptions
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'faq' ? 'active' : ''}`}
          aria-current={activeTab === 'faq' ? 'page' : undefined}
          onClick={() => setActiveTab('faq')}
        >
          FAQ
        </button>
      </nav>
    </header>
  )
}
