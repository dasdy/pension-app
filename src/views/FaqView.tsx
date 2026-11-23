import { GlossaryHtml } from '../components/GlossaryHtml'
import { getCountry } from '../lib/countries'
import {
  GENERAL_DATA_SOURCES,
  getDataSourcesFor,
  type DataSourceCategory,
} from '../lib/countries/dataSources'
import { useAppStore } from '../store/useAppStore'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'
import { countryName } from '../i18n/countryText'

const PRIVACY_ITEMS = [
  'faq:privacy.localHtml',
  'faq:privacy.noServerHtml',
  'faq:privacy.cloudflareHtml',
] as const

export function FaqView({ embed = false }: { embed?: boolean }) {
  const { t } = useTranslation(['common', 'faq'])
  const countryId = useAppStore((s) => s.countryId)
  const country = getCountry(countryId)
  const countrySources = getDataSourcesFor(countryId)

  const inner = (
    <div className="assumptions-inner">
      <header className="assumptions-lead">
        <h1 className="page-title assumptions-title">{t('faq:title')}</h1>
        <p className="assumptions-intro">{t('faq:intro')}</p>
      </header>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">{t('faq:privacy.title')}</h2>
        <ul className="assumptions-list">
          {PRIVACY_ITEMS.map((key) => (
            <li key={key}>
              <GlossaryHtml html={t(key)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">{t('faq:dataSources.title')}</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          <GlossaryHtml
            html={t('faq:dataSources.introHtml', { country: countryName(t, country) })}
          />
        </p>

        {countrySources.length > 0 ? (
          <DataSourceGroups categories={countrySources} />
        ) : (
          <p className="chart-card-sub" style={{ marginBottom: 14 }}>
            {t('faq:dataSources.empty')}
          </p>
        )}

        <h3 className="assumptions-sources-cross-title">
          {t('faq:dataSources.crossCountryTitle')}
        </h3>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          {t('faq:dataSources.crossCountryIntro')}
        </p>
        <DataSourceGroups categories={GENERAL_DATA_SOURCES} />
      </section>
    </div>
  )

  if (embed) {
    return <div className="view-wrap view-scroll view-assumptions">{inner}</div>
  }

  return (
    <main id="main-content" tabIndex={-1} className="view-wrap view-scroll view-assumptions">
      {inner}
    </main>
  )
}

function DataSourceGroups({ categories }: { categories: DataSourceCategory[] }) {
  const { t } = useTranslation(['common', 'faq'])
  return (
    <div className="assumptions-sources">
      {categories.map((cat) => (
        <div key={cat.titleKey} className="assumptions-sources-group">
          <h4 className="assumptions-sources-group-title">{tMsg(t, cat.titleKey)}</h4>
          <ul className="assumptions-list">
            {cat.sources.map((src) => (
              <li key={src.url}>
                <a
                  className="assumptions-source-link"
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {src.label}
                </a>
                {src.noteKey ? (
                  <GlossaryHtml html={tMsg(t, src.noteKey)} className="assumptions-source-note" />
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
