import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { DEFAULT_PREFERENCES, humanize } from '../prefs'
import { loadProfile, saveProfile } from '../profile'
import { STAGE_LABEL, fmtMoney, rankListings } from '../match'
import type { Listing, ListingType, Preferences, Range } from '../types'

interface Props {
  listings: Listing[]
  prefs: Preferences
  onSavePrefs: (p: Preferences) => void
  onOpenDiscover: () => void
}

type RangeKey = 'budget' | 'beds' | 'baths' | 'sqft'

const STAGES: ListingType[] = ['move_in_ready', 'under_construction', 'plan']

const RANGES: { key: RangeKey; label: string; step: number; money?: boolean }[] = [
  { key: 'budget', label: 'Budget ($)', step: 5000, money: true },
  { key: 'beds', label: 'Bedrooms', step: 1 },
  { key: 'baths', label: 'Bathrooms', step: 0.5 },
  { key: 'sqft', label: 'Square feet', step: 100 },
]

/** Range inputs are held as strings so users can clear and retype them. */
type RangeDraft = Record<RangeKey, { min: string; max: string }>

const toRangeDraft = (p: Preferences): RangeDraft => ({
  budget: { min: String(p.budget.min), max: String(p.budget.max) },
  beds: { min: String(p.beds.min), max: String(p.beds.max) },
  baths: { min: String(p.baths.min), max: String(p.baths.max) },
  sqft: { min: String(p.sqft.min), max: String(p.sqft.max) },
})

const parseNum = (s: string) => (s.trim() === '' ? NaN : Number(s))

function toggle<T>(list: T[], v: T): T[] {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]
}

export default function Settings({ listings, prefs, onSavePrefs, onOpenDiscover }: Props) {
  const [profile, setProfile] = useState(loadProfile)
  const [base, setBase] = useState<Preferences>(prefs)
  const [ranges, setRanges] = useState<RangeDraft>(() => toRangeDraft(prefs))
  const [errors, setErrors] = useState<string[]>([])
  const [saved, setSaved] = useState(false)

  const cityOptions = useMemo(() => {
    const s = new Set<string>(base.cities)
    for (const l of listings) if (l.city) s.add(l.city)
    return [...s].sort((a, b) => a.localeCompare(b))
  }, [listings, base.cities])

  const typeOptions = useMemo(() => {
    const s = new Set<string>(base.homeTypes)
    for (const l of listings) if (l.home_type) s.add(l.home_type)
    return [...s].sort((a, b) => a.localeCompare(b))
  }, [listings, base.homeTypes])

  /** Draft with parsed ranges when every field is valid, else null. */
  const parsed = useMemo(() => {
    const out: Partial<Record<RangeKey, Range>> = {}
    for (const { key } of RANGES) {
      const min = parseNum(ranges[key].min)
      const max = parseNum(ranges[key].max)
      if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < 0 || min > max) return null
      out[key] = { min, max }
    }
    return { ...base, ...out } as Preferences
  }, [base, ranges])

  const matchCount = useMemo(
    () => (parsed ? rankListings(parsed, listings).length : null),
    [parsed, listings],
  )

  const edit = () => setSaved(false)

  const setRange = (key: RangeKey, side: keyof Range, value: string) => {
    edit()
    setRanges((r) => ({ ...r, [key]: { ...r[key], [side]: value } }))
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const errs: string[] = []
    for (const { key, label } of RANGES) {
      const name = label.replace(/ \(\$\)$/, '')
      const min = parseNum(ranges[key].min)
      const max = parseNum(ranges[key].max)
      if (!Number.isFinite(min) || !Number.isFinite(max)) errs.push(`${name}: enter a minimum and a maximum number.`)
      else if (min < 0 || max < 0) errs.push(`${name}: values can't be negative.`)
      else if (min > max) errs.push(`${name}: minimum can't be greater than maximum.`)
    }
    setErrors(errs)
    if (errs.length || !parsed) {
      setSaved(false)
      return
    }
    saveProfile(profile)
    onSavePrefs(parsed)
    setSaved(true)
  }

  const reset = () => {
    edit()
    setErrors([])
    setBase(DEFAULT_PREFERENCES)
    setRanges(toRangeDraft(DEFAULT_PREFERENCES))
  }

  return (
    <form className="settings" onSubmit={onSubmit} noValidate>
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="lead">Update your profile and the home preferences used to rank homes.</p>
      </div>

      <section className="panel" aria-labelledby="profile-h">
        <div className="panel-head">
          <h2 id="profile-h">Profile</h2>
        </div>
        <div className="panel-body settings-fields">
          <p className="settings-note">There's no account system yet, so your profile is stored on this device only.</p>
          <label className="field">
            <span>Name</span>
            <input
              type="text"
              autoComplete="name"
              value={profile.name}
              onChange={(e) => { edit(); setProfile({ ...profile, name: e.target.value }) }}
            />
          </label>
          <div className="field-row">
            <label className="field">
              <span>Email</span>
              <input
                type="email"
                autoComplete="email"
                value={profile.email}
                onChange={(e) => { edit(); setProfile({ ...profile, email: e.target.value }) }}
              />
            </label>
            <label className="field">
              <span>Username</span>
              <input
                type="text"
                autoComplete="username"
                value={profile.username}
                onChange={(e) => { edit(); setProfile({ ...profile, username: e.target.value }) }}
              />
            </label>
          </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="prefs-h">
        <div className="panel-head">
          <h2 id="prefs-h">Home preferences</h2>
        </div>
        <div className="panel-body settings-fields">
          {RANGES.map(({ key, label, step, money }) => {
            const min = parseNum(ranges[key].min)
            const max = parseNum(ranges[key].max)
            return (
              <div key={key} className="field-row">
                <label className="field">
                  <span>{label} – min</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={step}
                    value={ranges[key].min}
                    onChange={(e) => setRange(key, 'min', e.target.value)}
                  />
                  {money && Number.isFinite(min) && <small>{fmtMoney(min)}</small>}
                </label>
                <label className="field">
                  <span>{label} – max</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={step}
                    value={ranges[key].max}
                    onChange={(e) => setRange(key, 'max', e.target.value)}
                  />
                  {money && Number.isFinite(max) && <small>{fmtMoney(max)}</small>}
                </label>
              </div>
            )
          })}

          <fieldset className="field">
            <legend>Cities</legend>
            <div className="checks">
              {cityOptions.map((c) => (
                <label key={c} className="check">
                  <input
                    type="checkbox"
                    checked={base.cities.includes(c)}
                    onChange={() => { edit(); setBase({ ...base, cities: toggle(base.cities, c) }) }}
                  />
                  <span>{c}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend>Home types</legend>
            <div className="checks">
              {typeOptions.map((t) => (
                <label key={t} className="check">
                  <input
                    type="checkbox"
                    checked={base.homeTypes.includes(t)}
                    onChange={() => { edit(); setBase({ ...base, homeTypes: toggle(base.homeTypes, t) }) }}
                  />
                  <span>{humanize(t)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="field">
            <legend>Stages</legend>
            <div className="checks">
              {STAGES.map((s) => (
                <label key={s} className="check">
                  <input
                    type="checkbox"
                    checked={base.stages.includes(s)}
                    onChange={() => { edit(); setBase({ ...base, stages: toggle(base.stages, s) }) }}
                  />
                  <span>{STAGE_LABEL[s]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span>Anything else you're looking for?</span>
            <textarea
              rows={3}
              value={base.notes}
              onChange={(e) => { edit(); setBase({ ...base, notes: e.target.value }) }}
            />
          </label>
        </div>
        <div className="panel-foot settings-foot">
          <p className="settings-count">
            {matchCount == null
              ? 'Fix the ranges above to see how many homes match.'
              : `${matchCount.toLocaleString('en-US')} ${matchCount === 1 ? 'home matches' : 'homes match'} these preferences`}
          </p>
          <div className="settings-actions">
            <button type="button" className="btn" onClick={reset}>Reset preferences to defaults</button>
            <button type="submit" className="btn primary">Save</button>
          </div>
        </div>
      </section>

      {errors.length > 0 && (
        <div className="settings-error" role="alert">
          <ul>
            {errors.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      <div role="status">
        {saved && (
          <p className="settings-saved">
            Saved. Discover and Matched now use these preferences.{' '}
            <button type="button" className="btn" onClick={onOpenDiscover}>Back to Discover</button>
          </p>
        )}
      </div>
    </form>
  )
}
