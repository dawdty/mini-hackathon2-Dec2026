import { readJSON, userKey, writeJSON } from './storage'
import type { Decision, Preferences } from './types'

/** The wizard's starting values; `area`, `homeTypes`, `stages` have no sensible default and must be chosen. */
export const DEFAULT_PREFERENCES: Preferences = {
  budget: { min: 300_000, max: 550_000 },
  area: null,
  homeTypes: [],
  beds: { min: 3, max: 5 },
  baths: { min: 2, max: 4 },
  sqft: { min: 1500, max: 3200 },
  acreage: null,
  stages: [],
  notes: '',
  priorities: {},
  strictness: 'balanced',
}

/** This account's saved preferences, or null before the wizard has been completed. Fields added later fall back to defaults. */
export function loadPreferences(username: string): Preferences | null {
  const saved = readJSON<Partial<Preferences> | null>(userKey(username, 'prefs'), null)
  return saved && { ...DEFAULT_PREFERENCES, ...saved }
}

export const savePreferences = (username: string, p: Preferences) => writeJSON(userKey(username, 'prefs'), p)

export const loadDecisions = (username: string) => readJSON<Record<number, Decision>>(userKey(username, 'decisions'), {})

export const saveDecisions = (username: string, d: Record<number, Decision>) => writeJSON(userKey(username, 'decisions'), d)

/** Accepted homes the account has not looked at on the Matched tab yet. */
export const loadUnseen = (username: string) => readJSON<number>(userKey(username, 'unseen'), 0)

export const saveUnseen = (username: string, n: number) => writeJSON(userKey(username, 'unseen'), n)

/** `single_family` → `Single family`. */
export function humanize(s: string): string {
  const t = s.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}
