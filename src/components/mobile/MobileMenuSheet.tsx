import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'
import { LanguageSwitch } from '../layout/LanguageSwitch'
import { COUNTRIES } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { tMsg } from '../../i18n/msg'

export function MobileMenuSheet({
  onClose,
  onOpenAssumptions,
  onOpenFaq,
}: {
  onClose: () => void
  onOpenAssumptions: () => void
  onOpenFaq: () => void
}) {
  const countryId = useAppStore((s) => s.countryId)
  const setCountry = useAppStore((s) => s.setCountry)
  const reset = useAppStore((s) => s.reset)
  const [confirmReset, setConfirmReset] = useState(false)
  const countrySelectId = useId()
  const { t } = useTranslation()

  useEffect(() => {
    const first = document.querySelector<HTMLElement>('.m-menu-sheet select, .m-menu-sheet button')
    first?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <button
        type="button"
        className="m-menu-backdrop"
        onClick={onClose}
        aria-label="Close menu"
        tabIndex={-1}
      />
      <dialog open className="m-menu-sheet" aria-modal="true" aria-label="App menu">
        <div className="m-menu-grip" />

        <div className="m-menu-row">
          <label className="label" htmlFor={countrySelectId}>
            Country
          </label>
          <label className="country-picker">
            <select
              id={countrySelectId}
              value={countryId}
              onChange={(e) => setCountry(e.target.value)}
            >
              {COUNTRIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.flag ? `${c.flag} ` : ''}
                  {tMsg(t, c.nameKey)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="m-menu-row">
          <span className="label" aria-hidden>
            {t('language.label')}
          </span>
          <LanguageSwitch />
        </div>

        <div className="m-menu-row">
          <span className="label">What's modelled</span>
          <button
            type="button"
            onClick={() => {
              onOpenAssumptions()
              onClose()
            }}
          >
            Assumptions →
          </button>
        </div>

        <div className="m-menu-row">
          <span className="label">Frequently asked</span>
          <button
            type="button"
            onClick={() => {
              onOpenFaq()
              onClose()
            }}
          >
            FAQ →
          </button>
        </div>

        <div className="m-menu-row">
          <span className="label">Start over</span>
          <button type="button" onClick={() => setConfirmReset(true)}>
            Reset
          </button>
        </div>
      </dialog>
      <ConfirmDialog
        open={confirmReset}
        destructive
        title="Reset all inputs?"
        message="This clears your saved values for this country and can't be undone."
        confirmLabel="Reset"
        onConfirm={() => {
          reset()
          setConfirmReset(false)
          onClose()
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  )
}
