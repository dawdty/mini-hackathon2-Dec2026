import { useId } from 'react'

export interface SegmentOption<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  legend: string
  options: SegmentOption<T>[]
  value: T
  onChange: (next: T) => void
  className?: string
}

/** A single-select radio group drawn as a row of segments. */
export default function SegmentedChoice<T extends string>({ legend, options, value, onChange, className }: Props<T>) {
  const name = useId()
  return (
    <fieldset className={className ? `segmented ${className}` : 'segmented'}>
      <legend className="field-label">{legend}</legend>
      <div className="segmented-row">
        {options.map((o) => (
          <label key={o.value} className="seg">
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
