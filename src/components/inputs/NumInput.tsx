import { Children, cloneElement, isValidElement, useId } from 'react'

interface NumInputProps {
  id?: string | undefined
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
}

export function NumInput({ id, value, onChange, step, min, max, suffix }: NumInputProps) {
  return (
    <div className="num-wrap">
      <input
        id={id}
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        aria-label={id ? undefined : suffix ? `Value in ${suffix}` : 'Numeric value'}
      />
      {suffix && <span className="num-suffix">{suffix}</span>}
    </div>
  )
}

export function PctInput({
  id,
  value01,
  onChange,
}: {
  id?: string
  value01: number
  onChange: (v: number) => void
}) {
  return (
    <NumInput
      id={id}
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
  const inputId = useId()
  const control = Children.map(children, (child) => {
    if (isValidElement<{ id?: string }>(child)) {
      return cloneElement(child, { id: child.props.id ?? inputId })
    }
    return child
  })

  return (
    <div className="in-row">
      <label htmlFor={inputId}>
        {label}
        {info}
      </label>
      {control}
      {hint && <div className="in-hint">{hint}</div>}
    </div>
  )
}
