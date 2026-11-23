import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Overlay } from '../overlay/Overlay'
import { LanguageSwitch } from '../layout/LanguageSwitch'
import { ThemeSwitch } from '../layout/ThemeSwitch'
import { CountrySelect } from '../layout/CountrySelect'
import { ResetControl } from '../layout/ResetControl'

export function MobileMenuSheet({
  onClose,
  onOpenAssumptions,
  onOpenFaq,
}: {
  onClose: () => void
  onOpenAssumptions: () => void
  onOpenFaq: () => void
}) {
  const countrySelectId = useId()
  const { t } = useTranslation()

  return (
    <>
      {/* Modal: the page behind is inert, Esc or a tap on the backdrop closes, focus returns to the
          menu button. */}
      <Overlay modal onClose={onClose} className="m-menu-sheet" ariaLabel={t('mobile.menu.aria')}>
        <div className="m-menu-grip" />

        <div className="m-menu-row">
          <label className="label" htmlFor={countrySelectId}>
            {t('country.label')}
          </label>
          <CountrySelect id={countrySelectId} />
        </div>

        <div className="m-menu-row">
          <span className="label" aria-hidden>
            {t('language.label')}
          </span>
          <LanguageSwitch />
        </div>

        <div className="m-menu-row">
          <span className="label" aria-hidden>
            {t('theme.label')}
          </span>
          <ThemeSwitch labels />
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
          <ResetControl onDone={onClose} />
        </div>
      </Overlay>
    </>
  )
}
