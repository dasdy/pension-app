import { getCountry } from '../../lib/countries'
import { useAppStore } from '../../store/useAppStore'

export function RealToggle() {
  const realMode = useAppStore((s) => s.realMode)
  const setRealMode = useAppStore((s) => s.setRealMode)
  const countryId = useAppStore((s) => s.countryId)
  const symbol = getCountry(countryId).currency.symbol

  return (
    <fieldset className="real-toggle">
      <legend className="sr-only">Money display mode</legend>
      <button
        type="button"
        className={`rt-btn ${realMode ? 'on' : ''}`}
        aria-pressed={realMode}
        onClick={() => setRealMode(true)}
      >
        Today&apos;s {symbol}
      </button>
      <button
        type="button"
        className={`rt-btn ${!realMode ? 'on' : ''}`}
        aria-pressed={!realMode}
        onClick={() => setRealMode(false)}
      >
        Future {symbol}
      </button>
    </fieldset>
  )
}
