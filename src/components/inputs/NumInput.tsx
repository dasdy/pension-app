import { Children, cloneElement, isValidElement, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { fmt } from '../../lib/format'
import { useCountryLocale } from '../../hooks/useCountryLocale'
import { useTransientNotice } from '../../hooks/useTransientNotice'

interface NumInputProps {
  id?: string | undefined
  value: number
  onChange: (v: number) => void
  step?: number
  min?: number
  max?: number
  suffix?: string
  /** Accessible name when no `<label htmlFor>` names the input (or to override it). */
  ariaLabel?: string
  inputMode?: 'numeric' | 'decimal'
  /**
   * Why `min` is what it is, when another field sets it (e.g. "Retirement can't come before
   * your current age."). Shown next to the range message.
   */
  minReason?: string
}

type DraftProblem = 'nan' | 'belowMin' | 'aboveMax'

function parseDraft(draft: string): number | null {
  if (draft.trim() === '') return null
  const n = Number(draft)
  return Number.isFinite(n) ? n : null
}

function problemOf(n: number | null, min?: number, max?: number): DraftProblem | null {
  if (n === null) return 'nan'
  if (min !== undefined && n < min) return 'belowMin'
  if (max !== undefined && n > max) return 'aboveMax'
  return null
}

/**
 * Numeric input that never commits a half-typed or out-of-range value.
 *
 * The field edits a local draft string. A draft is committed to `onChange` only when it parses
 * to a finite number inside `[min, max]`, so clearing a field to retype it doesn't write 0.
 * On blur (or Enter) an invalid draft is clamped to the nearest bound, or reverted when it
 * isn't a number, and a short notice says what happened. While the draft is out of range the
 * input is `aria-invalid` and described by the range message.
 */
export function NumInput({
  id,
  value,
  onChange,
  step,
  min,
  max,
  suffix,
  ariaLabel,
  inputMode,
  minReason,
}: NumInputProps) {
  const { t } = useTranslation()
  const locale = useCountryLocale()
  const msgId = useId()
  // null ⇒ not editing: show the committed value (so store-side changes always show through).
  const [draft, setDraft] = useState<string | null>(null)
  const [notice, setNotice] = useTransientNotice<{ text: string; reason?: string | undefined }>()

  const parsed = draft === null ? value : parseDraft(draft)
  // Only a parsed, out-of-range draft is flagged while typing. An empty draft is a normal step
  // while retyping, and is handled on blur.
  const problem = draft === null || parsed === null ? null : problemOf(parsed, min, max)

  const rangeText =
    min !== undefined && max !== undefined
      ? t('numInput.rangeBoth', { min: fmt.number(min, locale), max: fmt.number(max, locale) })
      : min !== undefined
        ? t('numInput.rangeMin', { min: fmt.number(min, locale) })
        : max !== undefined
          ? t('numInput.rangeMax', { max: fmt.number(max, locale) })
          : null

  const live = problem
    ? { text: rangeText ?? '', reason: problem === 'belowMin' ? minReason : undefined }
    : null
  const shown = live ?? notice

  const handleChange = (raw: string) => {
    setDraft(raw)
    setNotice(null)
    const n = parseDraft(raw)
    if (n !== null && problemOf(n, min, max) === null && n !== value) onChange(n)
  }

  const settle = () => {
    if (draft === null) return
    const n = parseDraft(draft)
    const p = problemOf(n, min, max)
    setDraft(null)
    if (p === 'nan') {
      setNotice({ text: t('numInput.reverted', { value: fmt.number(value, locale) }) })
    } else if (p === 'belowMin' && min !== undefined) {
      onChange(min)
      setNotice({
        text: t('numInput.clampedMin', { min: fmt.number(min, locale) }),
        reason: minReason,
      })
    } else if (p === 'aboveMax' && max !== undefined) {
      onChange(max)
      setNotice({ text: t('numInput.clampedMax', { max: fmt.number(max, locale) }) })
    }
  }

  return (
    <>
      <div className={`num-wrap${problem ? ' is-invalid' : ''}`}>
        <input
          id={id}
          type="number"
          value={draft ?? String(value)}
          step={step}
          min={min}
          max={max}
          inputMode={inputMode}
          aria-invalid={problem ? true : undefined}
          aria-describedby={shown ? msgId : undefined}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={settle}
          onKeyDown={(e) => {
            if (e.key === 'Enter') settle()
          }}
          aria-label={
            ariaLabel ??
            (id
              ? undefined
              : suffix
                ? t('numInput.valueIn', { unit: suffix })
                : t('numInput.numeric'))
          }
        />
        {suffix && <span className="num-suffix">{suffix}</span>}
      </div>
      {shown && (
        <output id={msgId} className={`num-msg${live ? ' is-invalid' : ''}`}>
          <span>{shown.text}</span>
          {shown.reason && <span> {shown.reason}</span>}
        </output>
      )}
    </>
  )
}

export function PctInput({
  id,
  value01,
  onChange,
  step = 0.1,
  min = 0,
  max = 30,
}: {
  id?: string
  value01: number
  onChange: (v: number) => void
  /** Step in percentage points (not decimal). Default 0.1; use 0.05 for fees. */
  step?: number
  /** Bounds in percentage points. Default 0–30. */
  min?: number
  max?: number
}) {
  // Precision tracks the step so a 0.05% step keeps two decimals (avoids 0.15 → 0.2 rounding).
  const decimals = step < 0.1 ? 2 : 1
  return (
    <NumInput
      id={id}
      value={Math.round(value01 * 100 * 10 ** decimals) / 10 ** decimals}
      onChange={(v) => onChange(v / 100)}
      step={step}
      min={min}
      max={max}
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
