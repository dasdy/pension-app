import { useTranslation } from 'react-i18next'
import { UI_LANGUAGES } from '../../i18n'
import { useAppStore } from '../../store/useAppStore'
import { SegmentedToggle } from '../inputs/SegmentedToggle'

/** EN / УКР toggle. A `SegmentedToggle`. */
export function LanguageSwitch() {
  const { t } = useTranslation()
  const uiLanguage = useAppStore((s) => s.uiLanguage)
  const setUiLanguage = useAppStore((s) => s.setUiLanguage)

  return (
    <SegmentedToggle
      className="language-switch"
      legend={t('language.label')}
      value={uiLanguage}
      onChange={(lang) => void setUiLanguage(lang)}
      options={UI_LANGUAGES.map((lang) => ({ value: lang, label: t(`language.${lang}`), lang }))}
    />
  )
}
