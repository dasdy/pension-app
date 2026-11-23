import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useScrollEdges } from '../../hooks/useScrollEdges'
import { calc } from '../../lib/calc'
import { getCountry } from '../../lib/countries'
import { fmt } from '../../lib/format'
import { useAppStore } from '../../store/useAppStore'
import { InputsPanel } from '../inputs/InputsPanel'
import type { Detent } from './sheetDetent'

export function MobileBottomSheet({ detent, onCycle }: { detent: Detent; onCycle: () => void }) {
  const { t } = useTranslation()
  const state = useAppStore()
  const country = getCountry(state.countryId)
  const net = calc.netSalary(state, state.salary)
  const total = calc.totalMonthlyContrib(state)
  const investPct = net > 0 ? Math.round((total / net) * 100) : 0
  const productCount = country.products.length
  const chipsRef = useRef<HTMLDivElement>(null)
  useScrollEdges(chipsRef)

  // One verb for growing the sheet (peek → half → full); "Collapse" only at the top.
  const adjustLabel = t(detent === 'full' ? 'mobile.sheet.collapse' : 'mobile.sheet.expand')

  return (
    <aside className="m-sheet" aria-label={t('mobile.sheet.aria')}>
      <button
        type="button"
        className="m-sheet-handle"
        onClick={onCycle}
        aria-label={t('mobile.sheet.cycle')}
      >
        <div className="grip" />
      </button>
      <div className="m-sheet-peek">
        <div className="m-sheet-peek-row">
          <div className="m-sheet-peek-title">
            {t('mobile.sheet.title')}
            <span className="sub">{t('mobile.sheet.sub')}</span>
          </div>
          <button type="button" className="m-sheet-adjust" onClick={onCycle}>
            {adjustLabel}
          </button>
        </div>
        <div className="m-sheet-chips scroll-fade" aria-hidden ref={chipsRef}>
          <div className="m-sheet-chip">
            {t('mobile.sheet.invest')} <span className="num">{investPct}%</span>
          </div>
          <div className="m-sheet-chip">
            {t('mobile.sheet.retire')} <span className="num">{state.retireAge}</span>
          </div>
          <div className="m-sheet-chip">
            {t('mobile.sheet.salary')}{' '}
            <span className="num">{fmt.moneyShort(state.salary, country.currency)}</span>
          </div>
          <div className="m-sheet-chip">
            <span className="num">{productCount}</span>{' '}
            {t('mobile.sheet.products', { count: productCount })}
          </div>
        </div>
      </div>
      <div className="m-sheet-body">
        <InputsPanel layout="sidebar" />
      </div>
    </aside>
  )
}
