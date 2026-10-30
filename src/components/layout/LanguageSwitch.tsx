import { useTranslation } from 'react-i18next'
import { UI_LANGUAGES } from '../../i18n'
import { useAppStore } from '../../store/useAppStore'

/** EN / УКР toggle. Same segmented look and `aria-pressed` semantics as `RealToggle`. */
export function LanguageSwitch() {
  const { t } = useTranslation()
  const uiLanguage = useAppStore((s) => s.uiLanguage)
  const setUiLanguage = useAppStore((s) => s.setUiLanguage)

  return (
    <fieldset className="real-toggle language-switch">
      <legend className="sr-only">{t('language.label')}</legend>
      {UI_LANGUAGES.map((lang) => (
        <button
          key={lang}
          type="button"
          lang={lang}
          className={`rt-btn ${uiLanguage === lang ? 'on' : ''}`}
          aria-pressed={uiLanguage === lang}
          onClick={() => {
            setUiLanguage(lang).catch((err: unknown) =>
              console.error('Failed to switch UI language', err),
            )
          }}
        >
          {t(`language.${lang}`)}
        </button>
      ))}
    </fieldset>
  )
}
