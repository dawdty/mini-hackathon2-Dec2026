import { useId } from 'react'
import type { CSSProperties } from 'react'
import type { Range } from '../types'

interface Props {
  /** Names the pair for assistive tech, e.g. "Budget". */
  label: string
  value: Range
  min: number
  max: number
  step: number
  onChange: (r: Range) => void
  format: (n: number) => string
  /** Whether min and max may be the same value (true for counts, false for continuous ranges). */
  allowEqual?: boolean
}

/** Two native range inputs stacked on one track; each thumb is clamped so the range never inverts. */
export default function RangeSlider({ label, value, min, max, step, onChange, format, allowEqual = false }: Props) {
  const id = useId()
  const gap = allowEqual ? 0 : step
  const frac = (n: number) => (max === min ? 0 : (n - min) / (max - min))
  const lo = frac(value.min)
  const hi = frac(value.max)

  return (
    <div className="range" role="group" aria-labelledby={`${id}-label`}>
      <span className="sr" id={`${id}-label`}>
        {label}
      </span>
      <output className="range-out" aria-live="polite">
        {format(value.min)} <span aria-hidden="true">–</span>
        <span className="sr"> to </span> {format(value.max)}
      </output>
      <div className="range-track" style={{ '--lo': lo, '--hi': hi } as CSSProperties}>
        <span className="range-fill" />
        {/* The min thumb goes on top once both sit near the top end, or it could never be dragged back down. */}
        <input
          type="range"
          className="range-input"
          style={{ zIndex: lo > 0.5 ? 2 : 1 }}
          min={min}
          max={max}
          step={step}
          value={value.min}
          aria-label={`Minimum ${label.toLowerCase()}`}
          aria-valuetext={format(value.min)}
          onChange={(e) => onChange({ min: Math.min(Number(e.target.value), value.max - gap), max: value.max })}
        />
        <input
          type="range"
          className="range-input"
          min={min}
          max={max}
          step={step}
          value={value.max}
          aria-label={`Maximum ${label.toLowerCase()}`}
          aria-valuetext={format(value.max)}
          onChange={(e) => onChange({ min: value.min, max: Math.max(Number(e.target.value), value.min + gap) })}
        />
      </div>
      <div className="range-ends" aria-hidden="true">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  )
}
