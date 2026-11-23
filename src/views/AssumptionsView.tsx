import { GlossaryHtml } from '../components/GlossaryHtml'
import { GlossaryLink } from '../components/GlossaryLink'
import { getCountry } from '../lib/countries'
import { useAppStore } from '../store/useAppStore'
import { useTranslation } from 'react-i18next'
import { tMsg } from '../i18n/msg'
import {
  countryName as resolveCountryName,
  productName,
  statePensionText,
} from '../i18n/countryText'

/** Static sections: title + ordered `*Html` body keys (ns-prefixed). */
const HOUSEHOLD_ITEMS = ['assumptions:household.livingCostsHtml'] as const

const RETURNS_ITEMS = [
  'assumptions:returns.fxHtml',
  'assumptions:returns.nominalHtml',
  'assumptions:returns.compoundingHtml',
  'assumptions:returns.volatilityDragHtml',
  'assumptions:returns.monteCarloVolHtml',
  'assumptions:returns.retirementReturnHtml',
  'assumptions:returns.inflationHtml',
  'assumptions:returns.realModeHtml',
  'assumptions:returns.drawdownSizingHtml',
  'assumptions:returns.sequencingHtml',
] as const

const CONTRIBUTIONS_ITEMS = [
  'assumptions:contributions.growHtml',
  'assumptions:contributions.endOfYearHtml',
  'assumptions:contributions.salaryHtml',
  'assumptions:contributions.subsidiesHtml',
  'assumptions:contributions.taxRefundHtml',
  'assumptions:contributions.singlePoolHtml',
] as const

const LIMITATIONS_ITEMS = [
  'assumptions:limitations.currentAgeHtml',
  'assumptions:limitations.retirementAgeHtml',
  'assumptions:limitations.snapshotHtml',
  'assumptions:limitations.meansTestedHtml',
  'assumptions:limitations.annuityPurchaseHtml',
  'assumptions:limitations.staysInvestedHtml',
  'assumptions:limitations.inheritanceHtml',
] as const

/**
 * Modelling-assumption notes. The structural sections (returns, inflation, tax model,
 * contributions, general limitations) apply to every country; the small "country-specific notes"
 * panel adapts to the active profile so labels (state-pension provider, currency, product set)
 * read correctly when the user switches countries.
 */
export function AssumptionsView({ embed = false }: { embed?: boolean }) {
  const { t } = useTranslation(['common', 'assumptions', 'countries'])
  const countryId = useAppStore((s) => s.countryId)
  const country = getCountry(countryId)
  const symbol = country.currency.symbol
  const countryName = resolveCountryName(t, country)
  const { provider, programLabel } = statePensionText(t, country)
  const params = { country: countryName, symbol }

  const inner = (
    <div className="assumptions-inner">
      <header className="assumptions-lead">
        <h1 className="page-title assumptions-title">{t('assumptions:title')}</h1>
        <p className="assumptions-intro">
          <GlossaryHtml html={t('assumptions:introHtml', params)} />
        </p>
      </header>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          {t('assumptions:country.title')}
        </h2>
        <p className="chart-card-sub" style={{ marginBottom: 14 }}>
          <GlossaryHtml html={t('assumptions:country.activeHtml', params)} />
        </p>
        <ul className="assumptions-list">
          <li>
            <GlossaryHtml html={t('assumptions:country.currencyHtml', params)} />
          </li>
          <li>
            <GlossaryHtml html={t('assumptions:country.pensionLeadHtml')} />
            {country.id === 'ca' ? (
              <>
                <GlossaryLink term="cpp">CPP</GlossaryLink>
                {' + '}
                <GlossaryLink term="oas">OAS</GlossaryLink>
              </>
            ) : country.statePensionLabelGloss ? (
              <GlossaryLink term={country.statePensionLabelGloss}>{programLabel}</GlossaryLink>
            ) : (
              programLabel
            )}
            <GlossaryHtml html={t('assumptions:country.pensionMidHtml')} />
            {country.statePensionProviderGloss ? (
              <strong>
                <GlossaryLink term={country.statePensionProviderGloss}>{provider}</GlossaryLink>
              </strong>
            ) : (
              <strong>{provider}</strong>
            )}
            <GlossaryHtml html={t('assumptions:country.pensionTrailHtml')} />
          </li>
          <li>
            <GlossaryHtml html={t('assumptions:country.productsLeadHtml')} />
            {country.products.map((p, i) => (
              <span key={p.key}>
                <strong>
                  {p.nameGloss ? (
                    <GlossaryLink term={p.nameGloss}>{productName(t, p)}</GlossaryLink>
                  ) : (
                    productName(t, p)
                  )}
                </strong>
                {i < country.products.length - 1 ? ', ' : ''}
              </span>
            ))}
            <GlossaryHtml html={t('assumptions:country.productsTrailHtml')} />
          </li>
          <li>
            <GlossaryHtml html={t('assumptions:country.benefitsHtml')} />
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          {t('assumptions:household.title')}
        </h2>
        <ul className="assumptions-list">
          {HOUSEHOLD_ITEMS.map((key) => (
            <li key={key}>
              <GlossaryHtml html={t(key)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          {t('assumptions:returns.title')}
        </h2>
        <ul className="assumptions-list">
          {RETURNS_ITEMS.map((key) => (
            <li key={key}>
              <GlossaryHtml html={t(key, params)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">{t('assumptions:tax.title')}</h2>
        <ul className="assumptions-list">
          <li>
            <GlossaryHtml html={t('assumptions:tax.withdrawalHtml')} />
          </li>
          {country.retirementTaxBrackets && (
            <li>
              <GlossaryHtml html={t('assumptions:tax.bracketsExceptionHtml', params)} />
            </li>
          )}
          <li>
            <GlossaryHtml
              html={t('assumptions:tax.payrollHtml', {
                country: countryName,
                payrollNote: tMsg(t, country.payrollBreakdownNoteKey),
              })}
            />
            {country.subnationalNoteKey && (
              <>
                {' '}
                <strong>{tMsg(t, country.subnationalNoteKey)}</strong>
              </>
            )}
          </li>
          <li>
            <GlossaryHtml html={t('assumptions:tax.blendedHtml')} />
          </li>
          {country.taxModelNoteKey && (
            <li>
              <GlossaryHtml html={tMsg(t, country.taxModelNoteKey)} />
            </li>
          )}
          <li>
            <GlossaryHtml html={t('assumptions:tax.constantHtml')} />
          </li>
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          {t('assumptions:contributions.title')}
        </h2>
        <ul className="assumptions-list">
          {CONTRIBUTIONS_ITEMS.map((key) => (
            <li key={key}>
              <GlossaryHtml html={t(key, params)} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card card-pad-lg assumptions-section">
        <h2 className="chart-card-title assumptions-section-title">
          {t('assumptions:limitations.title')}
        </h2>
        <ul className="assumptions-list">
          {LIMITATIONS_ITEMS.map((key) => (
            <li key={key}>
              <GlossaryHtml html={t(key)} />
            </li>
          ))}
        </ul>
      </section>

      <div className="note-callout">{t('assumptions:disclaimer')}</div>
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
