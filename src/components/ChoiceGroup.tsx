import { icon } from './icon'

export interface Choice<T extends string> {
  value: T
  label: string
  hint?: string
}

interface Props<T extends string> {
  /** Names the group for assistive tech; the visible question is the step heading. */
  legend: string
  options: Choice<T>[]
  selected: T[]
  onChange: (next: T[]) => void
}

/** Select-all-that-apply cards, each backed by a real checkbox. */
export default function ChoiceGroup<T extends string>({ legend, options, selected, onChange }: Props<T>) {
  const toggle = (v: T) => onChange(selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v])

  return (
    <fieldset className="choices">
      <legend className="sr">{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className="choice">
          <input type="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)} />
          <span className="choice-mark">
            <svg {...icon}>
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
          </span>
          <span className="choice-text">
            <span className="choice-label">{o.label}</span>
            {o.hint && <span className="choice-hint">{o.hint}</span>}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
