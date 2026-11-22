import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CurrencyDef } from '../lib/countries/types'
import { fmt } from '../lib/format'

interface Props {
  /** Monte Carlo plan-success share (0–1), or null before the first run lands. */
  successRate: number | null
  /** Headline projected monthly income (`picked.total`). */
  monthlyTotal: number
  /** Age the deterministic projection runs dry, or null. */
  depletionAge: number | null
  /** True while the Monte Carlo result lags the inputs; nothing is announced until it settles. */
  stale: boolean
  currency: CurrencyDef
}

/** Quiet period after the last change before announcing, so typing doesn't produce chatter. */
const SETTLE_MS = 1000

/**
 * Always-mounted polite live region that tells screen-reader users when an input change has
 * updated the headline results. It stays silent on page load (the initial result is read with
 * the page) and while the Monte Carlo run is stale.
 */
export function ResultsAnnouncer({
  successRate,
  monthlyTotal,
  depletionAge,
  stale,
  currency,
}: Props) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const lastRef = useRef<string | null>(null)

  const message =
    successRate === null || stale
      ? null
      : (() => {
          const params = {
            pct: fmt.decimal(successRate * 100, 0, currency.locale),
            income: fmt.money(monthlyTotal, currency),
          }
          return depletionAge === null
            ? t('announce.results', params)
            : t('announce.resultsDepletes', { ...params, age: depletionAge })
        })()

  useEffect(() => {
    if (message === null || message === lastRef.current) return
    if (lastRef.current === null) {
      lastRef.current = message
      return
    }
    const id = setTimeout(() => {
      lastRef.current = message
      setText(message)
    }, SETTLE_MS)
    return () => clearTimeout(id)
  }, [message])

  return (
    // <output> carries the implicit `status` role (a polite live region).
    <output aria-live="polite" aria-atomic="true" className="sr-only">
      {text}
    </output>
  )
}
