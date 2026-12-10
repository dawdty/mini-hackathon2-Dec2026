import type { Preferences } from './types'

export const DEFAULT_PREFERENCES: Preferences = {
  budget: { min: 300_000, max: 550_000 },
  cities: ['Raleigh', 'Cary', 'Apex', 'Wake Forest', 'Clayton'],
  homeTypes: ['single_family', 'townhome'],
  beds: { min: 3, max: 5 },
  baths: { min: 2, max: 4 },
  sqft: { min: 1500, max: 3200 },
  stages: ['move_in_ready', 'under_construction', 'plan'],
  notes: '',
}

/** Preferences saved by the (future) questionnaire, else a realistic default. */
export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem('prefs')
    if (raw) return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<Preferences>) }
  } catch {
    // unreadable storage or bad JSON: use defaults
  }
  return DEFAULT_PREFERENCES
}

export function savePreferences(p: Preferences): void {
  try {
    localStorage.setItem('prefs', JSON.stringify(p))
  } catch {
    // storage unavailable: preferences just won't persist
  }
}

/** `single_family` → `Single family`. */
export function humanize(s: string): string {
  const t = s.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
