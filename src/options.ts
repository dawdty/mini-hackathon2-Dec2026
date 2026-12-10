import { fmtAcre, fmtMoney, fmtNum } from './match'
import { listingCoords } from './geo'
import { activeNearby, describeNearby } from './nearby'
import type { Listing, ListingType, Preferences, Priority, PriorityKey, Range, SearchArea, Strictness } from './types'

/** Slider limits, taken from the spread of listings.json. */
export const BOUNDS = {
  price: { min: 150_000, max: 1_100_000, step: 10_000 },
  beds: { min: 2, max: 6, step: 1 },
  baths: { min: 1, max: 5, step: 0.5 },
  sqft: { min: 800, max: 4_600, step: 100 },
  acreage: { min: 0, max: 2, step: 0.25 },
} as const

export const DEFAULT_ACREAGE: Range = { min: 0.25, max: 1 }

/** Miles from the chosen city; 0 means that city only. */
export const RADIUS_OPTIONS = [0, 10, 25, 50] as const
export const DEFAULT_RADIUS = 10

/** Home types that can have a yard; the acreage question only applies to these. */
export const YARD_TYPES: readonly string[] = ['single_family', 'duplex', 'townhome']

export const hasYardType = (homeTypes: readonly string[]) => homeTypes.some((t) => YARD_TYPES.includes(t))

export const HOME_TYPE_LABEL: Record<string, string> = {
  single_family: 'Detached',
  townhome: 'Townhome',
  villa: 'Villa',
  condo: 'Condo',
  duplex: 'Duplex',
  apartment: 'Apartment',
}

const titleCase = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export const homeTypeLabel = (t: string) => HOME_TYPE_LABEL[t] ?? titleCase(t)

export interface HomeTypeOption {
  value: string
  label: string
  count: number
}

/** The home types present in the data, most common first. */
export function homeTypeOptions(listings: Listing[]): HomeTypeOption[] {
  const counts = new Map<string, number>()
  for (const l of listings) if (l.home_type) counts.set(l.home_type, (counts.get(l.home_type) ?? 0) + 1)
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([value, count]) => ({ value, label: homeTypeLabel(value), count }))
}

export const STAGE_OPTIONS: { value: ListingType; label: string }[] = [
  { value: 'move_in_ready', label: 'Ready to move in' },
  { value: 'under_construction', label: 'Under construction' },
  { value: 'plan', label: 'To-be built plans' },
]

export interface CityOption {
  city: string
  count: number
  lat: number | null
  lng: number | null
}

/** Cities with homes, most homes first. The center is the mean of the coordinates of that city's homes that have any. */
export function cityOptions(listings: Listing[]): CityOption[] {
  const acc = new Map<string, { count: number; lat: number; lng: number; n: number }>()
  for (const l of listings) {
    if (!l.city) continue
    const a = acc.get(l.city) ?? { count: 0, lat: 0, lng: 0, n: 0 }
    a.count++
    const c = listingCoords(l)
    if (c) {
      a.lat += c.lat
      a.lng += c.lng
      a.n++
    }
    acc.set(l.city, a)
  }
  return [...acc]
    .map(([city, a]) => ({ city, count: a.count, lat: a.n ? a.lat / a.n : null, lng: a.n ? a.lng / a.n : null }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
}

export const makeArea = (c: CityOption, radiusMiles: number): SearchArea => ({ city: c.city, radiusMiles, lat: c.lat, lng: c.lng })

export type StepId =
  | 'welcome'
  | 'budget'
  | 'location'
  | 'homeType'
  | 'beds'
  | 'baths'
  | 'sqft'
  | 'acreage'
  | 'stages'
  | 'notes'
  | 'priorities'
  | 'summary'

export const fmtRange = (r: Range, f: (n: number) => string) => `${f(r.min)} – ${f(r.max)}`
export const fmtAcres = (n: number) => `${fmtAcre(n)} ${n === 1 ? 'acre' : 'acres'}`

export const areaLabel = (a: SearchArea) => (a.radiusMiles > 0 ? `${a.city} + ${a.radiusMiles} mi` : `${a.city} only`)

export const PRIORITY_LABEL: Record<PriorityKey, string> = {
  budget: 'Budget',
  location: 'Location',
  homeType: 'Home type',
  beds: 'Bedrooms',
  baths: 'Baths',
  sqft: 'Square feet',
  acreage: 'Acreage',
  stage: 'Stage',
  nearby: 'Places nearby',
  notes: 'Additional needs',
}

export const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
  { value: 'must', label: 'Must-have' },
]

export const STRICTNESS_OPTIONS: { value: Strictness; label: string }[] = [
  { value: 'relaxed', label: 'Relaxed' },
  { value: 'balanced', label: 'Balanced' },
  { value: 'strict', label: 'Strict' },
]

/** The criteria the user answered, in wizard order: acreage only when set, notes only when non-blank. */
export function priorityKeys(p: Preferences): PriorityKey[] {
  const keys: PriorityKey[] = ['budget', 'location', 'homeType', 'beds', 'baths', 'sqft']
  if (p.acreage) keys.push('acreage')
  keys.push('stage')
  if (activeNearby(p)) keys.push('nearby')
  if (p.notes.trim()) keys.push('notes')
  return keys
}

const PRIORITY_WORD: Record<Priority, string> = { low: 'low', normal: 'normal', high: 'high', must: 'must-have' }

function describePriorities(p: Preferences): string {
  const strictness = STRICTNESS_OPTIONS.find((o) => o.value === p.strictness)?.label ?? 'Balanced'
  const set = priorityKeys(p)
    .filter((k) => (p.priorities[k] ?? 'normal') !== 'normal')
    .map((k) => `${PRIORITY_LABEL[k]}: ${PRIORITY_WORD[p.priorities[k] as Priority]}`)
  return [...(set.length ? set : ['All equal']), strictness].join(' · ')
}

export interface PrefRow {
  id: StepId
  label: string
  value: string
}

/** One row per answered question, for the summary. */
export function describePrefs(p: Preferences): PrefRow[] {
  const rows: PrefRow[] = [
    { id: 'budget', label: 'Budget', value: fmtRange(p.budget, fmtMoney) },
    { id: 'location', label: 'Where', value: p.area ? areaLabel(p.area) : 'Not set' },
    { id: 'homeType', label: 'Home type', value: p.homeTypes.map(homeTypeLabel).join(', ') || 'Not set' },
    { id: 'beds', label: 'Bedrooms', value: fmtRange(p.beds, fmtNum) },
    { id: 'baths', label: 'Baths', value: fmtRange(p.baths, fmtNum) },
    { id: 'sqft', label: 'Square feet', value: fmtRange(p.sqft, (n) => n.toLocaleString('en-US')) },
  ]
  if (p.acreage) rows.push({ id: 'acreage', label: 'Acreage', value: fmtRange(p.acreage, fmtAcre) + ' acres' })
  rows.push(
    { id: 'stages', label: 'Looking for', value: STAGE_OPTIONS.filter((s) => p.stages.includes(s.value)).map((s) => s.label).join(', ') || 'Not set' },
    { id: 'notes', label: 'Other needs', value: p.notes.trim() || 'None' },
  )
  const near = activeNearby(p)
  if (near) rows.push({ id: 'notes', label: 'Places nearby', value: describeNearby(near) })
  rows.push({ id: 'priorities', label: 'Priorities', value: describePriorities(p) })
  return rows
}
