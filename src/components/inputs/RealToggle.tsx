import { useAppStore } from '../../store/useAppStore'

export function RealToggle() {
  const realMode = useAppStore((s) => s.realMode)
  const setRealMode = useAppStore((s) => s.setRealMode)

  return (
    <div className="real-toggle" role="group" aria-label="Money display mode">
      <button
        type="button"
        className={`rt-btn ${realMode ? 'on' : ''}`}
        aria-pressed={realMode}
        onClick={() => setRealMode(true)}
      >
        Today&apos;s Kč
      </button>
      <button
        type="button"
        className={`rt-btn ${!realMode ? 'on' : ''}`}
        aria-pressed={!realMode}
        onClick={() => setRealMode(false)}
      >
        Future Kč
      </button>
    </div>
  )
}
