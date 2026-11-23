import { useTranslation } from 'react-i18next'
import { THEME_PREFS, useAppStore } from '../../store/useAppStore'

const ICON = { system: '◐', light: '☀', dark: '☾' } as const

/** Auto / light / dark. Same segmented look and `aria-pressed` semantics as `LanguageSwitch`. */
export function ThemeSwitch({ labels = false }: { labels?: boolean }) {
  const { t } = useTranslation()
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)

  return (
    <fieldset className="real-toggle theme-switch">
      <legend className="sr-only">{t('theme.label')}</legend>
      {THEME_PREFS.map((pref) => (
        <button
          key={pref}
          type="button"
          className={`rt-btn ${theme === pref ? 'on' : ''}`}
          aria-pressed={theme === pref}
          aria-label={labels ? undefined : t(`theme.${pref}`)}
          title={t(`theme.${pref}`)}
          onClick={() => setTheme(pref)}
        >
          <span aria-hidden>{ICON[pref]}</span>
          {labels && <> {t(`theme.${pref}`)}</>}
        </button>
      ))}
    </fieldset>
  )
}
