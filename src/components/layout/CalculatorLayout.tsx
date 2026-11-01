import { useTranslation } from 'react-i18next'
import { InputsPanel } from '../inputs/InputsPanel'

/**
 * The two-column calculator shell shared by Dashboard and Visuals: a scrolling
 * "Your inputs" sidebar (the `InputsPanel`) on the left and the view's own
 * content in `<main>` on the right. Only the sidebar subtitle differs between
 * the two views, so it's the single prop here.
 */
export function CalculatorLayout({
  inputsSubtitle,
  children,
}: {
  inputsSubtitle: string
  children: React.ReactNode
}) {
  const { t } = useTranslation(['common', 'inputs'])
  return (
    <div className="view-wrap view-grid">
      <aside className="view-col-scroll" aria-label={t('inputs:panel.aside')}>
        <div className="panel-title-wrap">
          <h2 className="panel-title">{t('inputs:panel.title')}</h2>
          <p className="panel-sub">{inputsSubtitle}</p>
        </div>
        <InputsPanel />
      </aside>

      <main id="main-content" tabIndex={-1} className="view-col-scroll col gap-4">
        {children}
      </main>
    </div>
  )
}
