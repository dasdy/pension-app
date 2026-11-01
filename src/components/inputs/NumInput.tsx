import { Children, cloneElement, isValidElement, useId } from 'react'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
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
        aria-label={
          id ? undefined : suffix ? t('numInput.valueIn', { unit: suffix }) : t('numInput.numeric')
        }
      />
      {suffix && <span className="num-suffix">{suffix}</span>}
    </div>
  )
}

export function PctInput({
  id,
  value01,
  onChange,
  step = 0.1,
}: {
  id?: string
  value01: number
  onChange: (v: number) => void
  /** Step in percentage points (not decimal). Default 0.1; use 0.05 for fees. */
  step?: number
}) {
  // Precision tracks the step so a 0.05% step keeps two decimals (avoids 0.15 → 0.2 rounding).
  const decimals = step < 0.1 ? 2 : 1
  return (
    <NumInput
      id={id}
      value={parseFloat((value01 * 100).toFixed(decimals))}
      onChange={(v) => onChange(v / 100)}
      step={step}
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
      <div className="in-label">
        <label htmlFor={inputId}>{label}</label>
        {info}
      </div>
      {control}
      {hint && <div className="in-hint">{hint}</div>}
    </div>
  )
}
