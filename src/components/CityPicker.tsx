import { useId, useMemo, useState } from 'react'
import { icon } from './icon'
import { DEFAULT_RADIUS, RADIUS_OPTIONS, makeArea } from '../options'
import type { CityOption } from '../options'
import type { SearchArea } from '../types'

interface Props {
  options: CityOption[]
  value: SearchArea | null
  onChange: (area: SearchArea | null) => void
}

const MAX_RESULTS = 8

/** Search for a city, then choose how far from it to look. */
export default function CityPicker({ options, value, onChange }: Props) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [radius, setRadius] = useState(value?.radiusMiles ?? DEFAULT_RADIUS)

  const q = query.trim().toLowerCase()
  const results = useMemo(
    () => (q ? options.filter((o) => o.city.toLowerCase().includes(q)) : options).slice(0, MAX_RESULTS),
    [options, q],
  )

  const pick = (c: CityOption) => {
    onChange(makeArea(c, radius))
    setQuery('')
  }
  const setRadiusMiles = (r: number) => {
    setRadius(r)
    if (value) onChange({ ...value, radiusMiles: r })
  }

  return (
    <div className="city-picker">
      {value && (
        <p className="city-chosen">
          <span className="chip">
            {value.city}
            <button type="button" aria-label={`Remove ${value.city}`} onClick={() => onChange(null)}>
              <svg {...icon}>
                <path d="m4 4 8 8M12 4l-8 8" />
              </svg>
            </button>
          </span>
        </p>
      )}

      <div className="field">
        <label className="field-label" htmlFor={`${id}-search`}>
          Search for a city
        </label>
        <input
          id={`${id}-search`}
          className="input"
          type="search"
          autoComplete="off"
          placeholder="Try Raleigh"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Enter picks the top result instead of submitting the wizard form.
            if (e.key === 'Enter' && q) {
              e.preventDefault()
              if (results[0]) pick(results[0])
            }
          }}
        />
      </div>

      <p className="sr" role="status">
        {results.length} {results.length === 1 ? 'city' : 'cities'} shown
      </p>
      {results.length === 0 ? (
        <p className="field-hint">No cities match “{query.trim()}”.</p>
      ) : (
        <ul className="city-list">
          {results.map((c) => (
            <li key={c.city}>
              <button type="button" className="city-option" aria-pressed={value?.city === c.city} onClick={() => pick(c)}>
                <span>{c.city}</span>
                <span className="city-count">
                  {c.count} {c.count === 1 ? 'home' : 'homes'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <fieldset className="segmented">
        <legend className="field-label">How far would you go?</legend>
        <div className="segmented-row">
          {RADIUS_OPTIONS.map((r) => (
            <label key={r} className="seg">
              <input type="radio" name={`${id}-radius`} checked={radius === r} onChange={() => setRadiusMiles(r)} />
              <span>{r === 0 ? 'This city only' : `${r} mi`}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
