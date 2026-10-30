import { useTranslation } from 'react-i18next'
import { tMsg, type MsgDescriptor } from '../../i18n/msg'

export interface MeterSegment {
  /** Upper bound of this colour band as a fraction of the track (0–1), ascending. */
  end: number
  color: string
}

interface Props {
  /** Left-hand caption describing the comparison (e.g. "vs net salary today"). */
  label: MsgDescriptor
  /** Marker position as a fraction of the track (0–1); caller caps out-of-range values. */
  marker: number
  /** Ascending colour bands painted across the track. */
  segments: MeterSegment[]
  /** Right-hand status pill (the headline number or band name lives here). */
  pill?: { text: MsgDescriptor; className: string } | undefined
  /** Optional plain-language verdict under the bar. */
  note?: MsgDescriptor | undefined
  ariaLabel: MsgDescriptor
}

/**
 * A horizontal "thermometer" / bullet meter: a segmented colour track with a single
 * marker. Used on Visuals for the adequacy comparisons (replacement rate, spending
 * coverage, living-standard band) — a compact, cohesive alternative to radial gauges
 * that doesn't crowd at three-across. Pure CSS (see `.meter*` in global.css), so it
 * stays out of the ECharts bundle.
 */
export function ThermometerMeter({ label, marker, segments, pill, note, ariaLabel }: Props) {
  const { t } = useTranslation()
  const stops = segments
    .map((s, i) => {
      const start = i === 0 ? 0 : segments[i - 1].end
      return `${s.color} ${(start * 100).toFixed(2)}% ${(s.end * 100).toFixed(2)}%`
    })
    .join(', ')
  const markerPct = Math.max(0, Math.min(1, marker)) * 100

  return (
    <div className="meter">
      <div className="meter-head">
        <span className="meter-label">{tMsg(t, label)}</span>
        {pill && <span className={`pill ${pill.className}`}>{tMsg(t, pill.text)}</span>}
      </div>
      <figure
        className="meter-track"
        aria-label={tMsg(t, ariaLabel)}
        style={{ background: `linear-gradient(90deg, ${stops})` }}
      >
        <span className="meter-marker" aria-hidden="true" style={{ left: `${markerPct}%` }} />
      </figure>
      {note && <p className="meter-note">{tMsg(t, note)}</p>}
    </div>
  )
}
