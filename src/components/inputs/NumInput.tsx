interface NumInputProps {
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
}

export function NumInput({ value, onChange, step, min, max, suffix }: NumInputProps) {
  return (
    <div className="num-wrap">
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        aria-label={suffix ? `Value in ${suffix}` : 'Numeric value'}
      />
      {suffix && <span className="num-suffix">{suffix}</span>}
    </div>
  )
}

export function PctInput({
  value01,
  onChange,
}: {
  value01: number
  onChange: (v: number) => void
}) {
  return (
    <NumInput
      value={parseFloat((value01 * 100).toFixed(1))}
      onChange={(v) => onChange(v / 100)}
      step={0.1}
      min={0}
      max={30}
      suffix="%"
    />
  )
}

export function InputRow({
  label,
  children,
  hint,
  info,
}: {
  label: string
  children: React.ReactNode
  hint?: string
  info?: React.ReactNode
}) {
  return (
    <div className="in-row">
      <label>
        {label}
        {info}
      </label>
      {children}
      {hint && <div className="in-hint">{hint}</div>}
    </div>
  )
}
