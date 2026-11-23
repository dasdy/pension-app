import { useTranslation } from 'react-i18next'
import { THEME_PREFS, useAppStore } from '../../store/useAppStore'
import { SegmentedToggle } from '../inputs/SegmentedToggle'

const ICON = { system: '◐', light: '☀', dark: '☾' } as const

/** Auto / light / dark. A `SegmentedToggle`. */
export function ThemeSwitch({ labels = false }: { labels?: boolean }) {
  const { t } = useTranslation()
  const theme = useAppStore((s) => s.theme)
  const setTheme = useAppStore((s) => s.setTheme)

  return (
    <SegmentedToggle
      className="theme-switch"
      legend={t('theme.label')}
      value={theme}
      onChange={setTheme}
      options={THEME_PREFS.map((pref) => ({
        value: pref,
        label: (
          <>
            <span aria-hidden>{ICON[pref]}</span>
            {labels && <> {t(`theme.${pref}`)}</>}
          </>
        ),
        ariaLabel: labels ? undefined : t(`theme.${pref}`),
        title: t(`theme.${pref}`),
      }))}
    />
  )
}
