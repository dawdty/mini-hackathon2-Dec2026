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
}

/** This account's saved preferences, or null before the wizard has been completed. */
export const loadPreferences = (username: string) => readJSON<Preferences | null>(userKey(username, 'prefs'), null)

export const savePreferences = (username: string, p: Preferences) => writeJSON(userKey(username, 'prefs'), p)

export const loadDecisions = (username: string) => readJSON<Record<number, Decision>>(userKey(username, 'decisions'), {})

export const saveDecisions = (username: string, d: Record<number, Decision>) => writeJSON(userKey(username, 'decisions'), d)

/** Accepted homes the account has not looked at on the Matched tab yet. */
export const loadUnseen = (username: string) => readJSON<number>(userKey(username, 'unseen'), 0)

export const saveUnseen = (username: string, n: number) => writeJSON(userKey(username, 'unseen'), n)
