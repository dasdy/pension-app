interface Props {
  successRate: number
  medianDepletionAge: number | null
  lifeExp: number
  /** Highest fixed withdrawal rate (decimal) that clears `confidence`, or null if none does. */
  maxSafeRate: number | null
  /** Confidence threshold behind `maxSafeRate` (e.g. 0.9). */
  confidence: number
}

export function PlanSuccessReadout({
  successRate,
  medianDepletionAge,
  lifeExp,
  maxSafeRate,
  confidence,
}: Props) {
  const pct = Math.round(successRate * 100)
  const confPct = Math.round(confidence * 100)
  const pillClass =
    successRate >= 0.85
      ? 'pill-good'
      : successRate >= 0.6
        ? 'pill-info'
        : successRate >= 0.35
          ? 'pill-warn'
          : 'pill-bad'

  const verdict =
    successRate >= 0.95
      ? `Plan lasts to age ${lifeExp} in ${pct}% of simulations — robust.`
      : successRate >= 0.7
        ? `Plan lasts to age ${lifeExp} in ${pct}% of simulations.`
        : `Plan only lasts to ${lifeExp} in ${pct}% of simulations${
            medianDepletionAge !== null ? ` — median depletion at age ${medianDepletionAge}` : ''
          }.`

  const swrText =
    maxSafeRate === null
      ? `No fixed withdrawal rate clears ${confPct}% confidence at these settings — the plan leans on a shrinking-but-not-zero draw.`
      : `Max sustainable withdrawal rate at ${confPct}% confidence: ${(maxSafeRate * 100).toFixed(1)}% of the pot per year (the “4% rule”, computed for your plan).`

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        marginTop: 12,
        padding: '10px 12px',
        background: 'var(--bg-2)',
        border: '1px solid var(--hair)',
        borderRadius: 6,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className={`pill ${pillClass}`}>Plan success {pct}%</span>
        <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderTop: '1px dashed var(--hair)',
          paddingTop: 8,
        }}
      >
        <span className={`pill ${maxSafeRate === null ? 'pill-warn' : 'pill-info'}`}>
          {maxSafeRate === null ? 'SWR n/a' : `SWR ${(maxSafeRate * 100).toFixed(1)}%`}
        </span>
        <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{swrText}</span>
      </div>
    </div>
  )
}
