import { useTranslation } from 'react-i18next'
import { InputsPanel } from '../components/inputs/InputsPanel'

export function InputsView() {
  const { t } = useTranslation(['common', 'inputs'])
  return (
    <main id="main-content" tabIndex={-1} className="view-wrap view-scroll view-inputs">
      <div className="inputs-view-inner">
        <header className="inputs-view-lead">
          <h1 className="page-title inputs-view-title">{t('inputs:panel.title')}</h1>
          <p className="inputs-view-intro">{t('inputs:panel.subtitle')}</p>
        </header>
        <InputsPanel layout="grid" />
      </div>
    </main>
  )
}
