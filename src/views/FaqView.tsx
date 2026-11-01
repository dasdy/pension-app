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

export function FaqView({ embed = false }: { embed?: boolean }) {
  const { t } = useTranslation()
  const countryId = useAppStore((s) => s.countryId)
  const country = getCountry(countryId)
  const countrySources = getDataSourcesFor(countryId)

  const inner = (
    <div className="assumptions-inner">
      <header className="assumptions-lead">
        <h1 className="assumptions-title">FAQ</h1>
        <p className="assumptions-intro">
          Privacy, data handling, and where the bundled defaults come from.
        </p>
      </header>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Is my data sent anywhere?</h2>
        <ul className="assumptions-list">
          <li>
            <strong>No.</strong> Everything you type — age, salary, contributions, product settings
            — stays in your browser. The app runs entirely client-side and saves your inputs to your
            browser&apos;s <code>localStorage</code> on your own device.
          </li>
          <li>
            This site does <strong>not</strong> send your inputs, results, or any analytics to a
            server. There is no account, no sign-in, and no tracking pixel. Clearing your browser
            storage wipes your data permanently.
          </li>
          <li>
            The site is served through <strong>Cloudflare</strong>, which may set a short-lived{' '}
            <code>__cf_bm</code> cookie. It is a bot-management cookie used to distinguish automated
            traffic from real visitors and protect the site from abuse; it expires after about 30
            minutes of inactivity and does not identify you or track you across other websites.
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">Recommended data sources</h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          Where the bundled defaults for <strong>{countryName(t, country)}</strong> come from, and
          where to check for fresher figures. Sources may move or change their URLs over time.
        </p>

        {countrySources.length > 0 ? (
          <DataSourceGroups categories={countrySources} />
        ) : (
          <p className="chart-card-sub" style={{ marginBottom: 14 }}>
            No curated country-specific sources yet — use the general references below.
          </p>
        )}

        <h3 className="assumptions-sources-cross-title">Cross-country references</h3>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          Comparable datasets across countries — useful for sanity-checking inputs against
          international benchmarks.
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
  const { t } = useTranslation()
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
