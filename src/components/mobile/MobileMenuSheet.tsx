import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ConfirmDialog } from '../ConfirmDialog'
import { LanguageSwitch } from '../layout/LanguageSwitch'
import { COUNTRIES } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'
import { countryName } from '../../i18n/countryText'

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
        aria-label={t('mobile.menu.close')}
        tabIndex={-1}
      />
      <dialog open className="m-menu-sheet" aria-modal="true" aria-label={t('mobile.menu.aria')}>
        <div className="m-menu-grip" />

        <div className="m-menu-row">
          <label className="label" htmlFor={countrySelectId}>
            {t('country.label')}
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
                  {countryName(t, c)}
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
          <span className="label">{t('mobile.menu.modelled')}</span>
          <button
            type="button"
            onClick={() => {
              onOpenAssumptions()
              onClose()
            }}
          >
            {t('mobile.menu.openAssumptions')}
          </button>
        </div>

        <div className="m-menu-row">
          <span className="label">{t('mobile.menu.frequentlyAsked')}</span>
          <button
            type="button"
            onClick={() => {
              onOpenFaq()
              onClose()
            }}
          >
            {t('mobile.menu.openFaq')}
          </button>
        </div>

        <div className="m-menu-row">
          <span className="label">{t('mobile.menu.startOver')}</span>
          <button type="button" onClick={() => setConfirmReset(true)}>
            {t('reset.button')}
          </button>
        </div>
      </dialog>
      <ConfirmDialog
        open={confirmReset}
        destructive
        title={t('reset.title')}
        message={t('reset.message')}
        confirmLabel={t('reset.button')}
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
