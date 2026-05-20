interface Props {
  successRate: number
  medianDepletionAge: number | null
  lifeExp: number
}

export function PlanSuccessReadout({ successRate, medianDepletionAge, lifeExp }: Props) {
  const pct = Math.round(successRate * 100)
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

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginTop: 12,
        padding: '10px 12px',
        background: 'var(--bg-2)',
        border: '1px solid var(--hair)',
        borderRadius: 6,
      }}
    >
      <span className={`pill ${pillClass}`}>Plan success {pct}%</span>
      <span style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.5 }}>{verdict}</span>
    </div>
  )
}
