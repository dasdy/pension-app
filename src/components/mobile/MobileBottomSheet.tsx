import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { useAppStore } from '../../store/useAppStore'
import { InputsPanel } from '../inputs/InputsPanel'
import type { Detent } from './sheetDetent'

export function MobileBottomSheet({ detent, onCycle }: { detent: Detent; onCycle: () => void }) {
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const net = calc.netSalary(state, state.salary)
  const total = calc.totalMonthlyContrib(state)
  const investPct = net > 0 ? Math.round((total / net) * 100) : 0
  const productCount = country.products.length

  const adjustLabel = detent === 'peek' ? 'Adjust ↑' : detent === 'half' ? 'Expand ↑' : 'Collapse ↓'

  return (
    <aside className="m-sheet" aria-label="Your plan inputs">
      <div
        className="m-sheet-handle"
        onClick={onCycle}
        role="button"
        aria-label="Cycle sheet position"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onCycle()
          }
        }}
      >
        <div className="grip" />
      </div>
      <div className="m-sheet-peek">
        <div className="m-sheet-peek-row">
          <div className="m-sheet-peek-title">
            Your plan
            <span className="sub">tap to adjust — results update live</span>
          </div>
          <button type="button" className="m-sheet-adjust" onClick={onCycle}>
            {adjustLabel}
          </button>
        </div>
        <div className="m-sheet-chips" aria-hidden>
          <div className="m-sheet-chip">
            invest <span className="num">{investPct}%</span>
          </div>
          <div className="m-sheet-chip">
            retire <span className="num">{state.retireAge}</span>
          </div>
          <div className="m-sheet-chip">
            salary <span className="num">{fmt.moneyShort(state.salary, country.currency)}</span>
          </div>
          <div className="m-sheet-chip">
            <span className="num">{productCount}</span> products
          </div>
        </div>
      </div>
      <div className="m-sheet-body">
        <InputsPanel layout="sidebar" />
      </div>
    </aside>
  )
}
