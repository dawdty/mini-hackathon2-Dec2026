import { distanceMiles, withinArea } from './geo'
import { activeNearby, keywordNotes, nearbyFacts, nearbyFit, nearbyReasons } from './nearby'
import type { Listing, ListingType, Preferences, Priority, PriorityKey, Range, Strictness } from './types'

const inRange = (v: number, r: Range) => v >= r.min && v <= r.max

export const hasImage = (l: Listing) => !!(l.image_url || l.community?.image_url)

const STOP = new Set(['with', 'that', 'this', 'have', 'would', 'like', 'want', 'need', 'some', 'near', 'room', 'home', 'house', 'good', 'nice', 'must', 'very', 'also', 'more', 'than', 'about', 'around', 'close'])

/** Meaningful words from the free-text note, singularized. */
function noteWords(notes: string): string[] {
  const words = notes.toLowerCase().match(/[a-z]{4,}/g) ?? []
  return [...new Set(words.filter((w) => !STOP.has(w)).map((w) => w.replace(/s$/, '')))]
}

function haystack(l: Listing): string {
  return [(l.features ?? []).join(' ').replace(/_/g, ' '), l.incentives, l.notes, l.community?.name, l.parking?.summary]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
}

function matchedNoteWords(prefs: Preferences, l: Listing): string[] {
  const notes = keywordNotes(prefs)
  if (!notes.trim()) return []
  const h = haystack(l)
  return noteWords(notes).filter((w) => h.includes(w))
}

const SQFT_PER_ACRE = 43_560

/** Lot size in acres, or null when the lot size is not known. */
export function listingAcres(l: Listing): number | null {
  return typeof l.lot_sqft === 'number' ? l.lot_sqft / SQFT_PER_ACRE : null
}

export type CriterionKey = PriorityKey
export interface CriterionResult {
  key: CriterionKey
  label: string
  /** Effective weight: base weight × priority multiplier. */
  weight: number
  priority: Priority
  /** 0–1, or null when the builder did not say. */
  fit: number | null
}
export interface MatchScore {
  /** 0–100 */
  score: number
  /** Criteria the user expressed a preference for (skipped ones are absent). */
  criteria: CriterionResult[]
  unknown: number
}

interface StrictnessConfig {
  /** Fit at a range edge; inside the range it rises to 1 only in the sweet spot. */
  edgeFit: number
  /** Multiplier on out-of-range tolerances. */
  tolerance: number
  unknownCredit: number
}
const STRICTNESS: Record<Strictness, StrictnessConfig> = {
  relaxed: { edgeFit: 0.85, tolerance: 1.5, unknownCredit: 0.4 },
  balanced: { edgeFit: 0.7, tolerance: 1, unknownCredit: 0.3 },
  strict: { edgeFit: 0.55, tolerance: 0.5, unknownCredit: 0.2 },
}
const PRIORITY_MULTIPLIER: Record<Priority, number> = { low: 0.5, normal: 1, high: 2, must: 2 }
/** A known-but-imperfect must-have keeps a home out of the top pill band. */
const MUST_CAP = 89

/** Full-credit zone inside the range, as fractions of its width. */
type SweetSpot = [lo: number, hi: number]
const MIDDLE: SweetSpot = [0.4, 0.6]
const LOW_END: SweetSpot = [0, 0.3]

/** Tolerance beyond the violated bound where fit reaches 0 (`pct`: share of that bound; `abs`: units). */
type Tolerance = { pct: number } | { abs: number }

/**
 * 1 inside the sweet spot, easing to cfg.edgeFit at the range edges, then to 0 at `tol` beyond the bound.
 * Being merely in range is not a perfect match: that is what keeps 100% rare.
 */
function rangeScore(v: number, r: Range, sweet: SweetSpot, tol: Tolerance, cfg: StrictnessConfig): number {
  if (!inRange(v, r)) {
    const bound = v < r.min ? r.min : r.max
    const t = ('pct' in tol ? bound * tol.pct : tol.abs) * cfg.tolerance
    return t > 0 ? Math.max(0, cfg.edgeFit * (1 - Math.abs(v - bound) / t)) : 0
  }
  const width = r.max - r.min
  if (width <= 0) return 1
  const lo = r.min + sweet[0] * width
  const hi = r.min + sweet[1] * width
  if (v >= lo && v <= hi) return 1
  const [edge, start] = v < lo ? [r.min, lo] : [r.max, hi]
  return start === edge ? 1 : 1 - (1 - cfg.edgeFit) * (Math.abs(v - start) / Math.abs(edge - start))
}

/**
 * 0–100 preference match: weighted mean of per-question fits (design.md Preferences 1–9). Questions the user left
 * open are skipped; unknown listing values (null) earn UNKNOWN_CREDIT but still count, so sparse rows score low.
 * Range questions give full credit only in a sweet spot (see rangeScore). Acreage stays unknown (null) until listings carry a lot-size field.
 */
export function matchScore(prefs: Preferences, l: Listing): MatchScore {
  const cfg = STRICTNESS[prefs.strictness] ?? STRICTNESS.balanced
  const criteria: CriterionResult[] = []
  const add = (key: CriterionKey, label: string, base: number, fit: number | null) => {
    const priority = prefs.priorities[key] ?? 'normal'
    criteria.push({ key, label, weight: base * PRIORITY_MULTIPLIER[priority], priority, fit })
  }
  // A must-have range gets no tolerance: any value outside it scores 0 and drops the home.
  const ranged = (key: CriterionKey, label: string, weight: number, v: number | null, r: Range, sweet: SweetSpot, tol: Tolerance) =>
    add(key, label, weight, v == null ? null : rangeScore(v, r, sweet, prefs.priorities[key] === 'must' ? { abs: 0 } : tol, cfg))

  // Budget: full credit in the cheaper 30% of the range; nearing the max costs points.
  ranged('budget', 'Budget', 25, l.price, prefs.budget, LOW_END, { pct: 0.15 })
  if (prefs.area) {
    const inArea = withinArea(prefs.area, l)
    add('location', 'Location', 15, inArea == null ? null : inArea ? 1 : 0)
  }
  if (prefs.homeTypes.length) add('homeType', 'Home type', 10, l.home_type == null ? null : prefs.homeTypes.includes(l.home_type) ? 1 : 0)
  ranged('beds', 'Beds', 15, l.beds, prefs.beds, MIDDLE, { abs: 1 })
  ranged('baths', 'Baths', 10, l.baths, prefs.baths, MIDDLE, { abs: 1 })
  ranged('sqft', 'Square feet', 15, l.sqft, prefs.sqft, MIDDLE, { pct: 0.15 })
  if (prefs.acreage) ranged('acreage', 'Acreage', 10, listingAcres(l), prefs.acreage, MIDDLE, { pct: 0.25 })
  if (prefs.stages.length) add('stage', 'Stage', 5, prefs.stages.includes(l.listing_type) ? 1 : 0)
  // Places from the notes ("near the airport", "Trader Joe's nearby"), measured by distance.
  const intent = activeNearby(prefs)
  if (intent) {
    const facts = nearbyFacts(intent, l)
    add('nearby', 'Places nearby', 15, facts == null ? null : nearbyFit(facts, prefs.priorities.nearby === 'must'))
  }
  const words = noteWords(keywordNotes(prefs))
  if (words.length) add('notes', 'Additional needs', 5, Math.min(1, matchedNoteWords(prefs, l).length / Math.min(3, words.length)))

  let num = 0
  let den = 0
  let unknown = 0
  let capped = false
  for (const c of criteria) {
    den += c.weight
    if (c.fit == null) unknown++
    else if (c.priority === 'must' && c.fit < 1) capped = true
    num += c.weight * (c.fit ?? cfg.unknownCredit)
  }
  // Floor, not round: 99.6 is not a perfect match.
  const raw = den ? Math.floor((100 * num) / den) : 0
  return { score: capped ? Math.min(raw, MUST_CAP) : raw, criteria, unknown }
}

/**
 * Listings worth showing, best match first; ties put homes with a photo first. A home is dropped when any criterion
 * other than notes scores 0: a known pick it misses, or a range value beyond its tolerance (none for must-haves).
 * Near misses stay, scored lower.
 */
export function rankListings(prefs: Preferences, listings: Listing[]): Listing[] {
  return listings
    .map((l) => ({ l, m: matchScore(prefs, l), img: hasImage(l) ? 1 : 0 }))
    .filter((x) => x.m.criteria.every((c) => c.key === 'notes' || c.fit !== 0))
    .sort((a, b) => b.m.score - a.m.score || b.img - a.img || a.l.id - b.l.id)
    .map((x) => x.l)
}

export const STAGE_LABEL: Record<ListingType, string> = {
  move_in_ready: 'Move-in ready',
  under_construction: 'Under construction',
  plan: 'To be built',
}

export const fmtMoney = (n: number) => '$' + Math.round(n).toLocaleString('en-US')
const fmtK = (n: number) => '$' + Math.round(n / 1000).toLocaleString('en-US') + 'k'
export const fmtNum = (n: number) => String(Number.isInteger(n) ? n : +n.toFixed(1))
/** Acres need two decimals: the slider steps by a quarter. */
export const fmtAcre = (n: number) => String(+n.toFixed(2))

function featureLabel(f: string): string | null {
  if (/\d/.test(f) || f.length > 28) return null
  const t = f.replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function rangeFit(v: number, r: Range, unit: string): string {
  const label = `${fmtNum(v)} ${unit}`
  const span = `${fmtNum(r.min)}–${fmtNum(r.max)}`
  if (r.min === r.max) return `${label}, just what you asked for`
  if (v === r.max) return `${label}, top of your ${span} range`
  if (v === r.min) return `${label}, bottom of your ${span} range`
  return `${label}, within your ${span} range`
}

/**
 * 2–4 short reasons this listing fits the preferences. Pure and synchronous on purpose:
 * an LLM-backed variant can replace it with the same `(prefs, listing) => string[]` shape.
 */
export function explainMatch(prefs: Preferences, l: Listing): string[] {
  const out: string[] = []

  if (l.price != null && inRange(l.price, prefs.budget)) {
    const under = prefs.budget.max - l.price
    out.push(under >= 1000 ? `${fmtK(under)} under your max budget at ${fmtMoney(l.price)}` : `${fmtMoney(l.price)} fits your budget`)
  }
  if (l.beds != null && inRange(l.beds, prefs.beds)) out.push(rangeFit(l.beds, prefs.beds, l.beds === 1 ? 'bed' : 'beds'))
  if (l.sqft != null && inRange(l.sqft, prefs.sqft)) {
    out.push(`${l.sqft.toLocaleString('en-US')} sqft, within your ${prefs.sqft.min.toLocaleString('en-US')}–${prefs.sqft.max.toLocaleString('en-US')} range`)
  }

  // Asked for by name in the notes, so they go near the top.
  const intent = activeNearby(prefs)
  const facts = intent && nearbyFacts(intent, l)
  if (facts) out.push(...nearbyReasons(facts).slice(0, 2))

  if (prefs.area && withinArea(prefs.area, l) === true) {
    const miles = distanceMiles(prefs.area, l)
    out.push(miles != null && prefs.area.radiusMiles > 0 ? `${Math.round(miles)} mi from ${prefs.area.city}` : `In ${prefs.area.city}, your chosen area`)
  }
  const acres = listingAcres(l)
  if (prefs.acreage && acres != null && inRange(acres, prefs.acreage)) out.push(`${fmtAcre(acres)} acres, within your ${fmtAcre(prefs.acreage.min)}–${fmtAcre(prefs.acreage.max)} acre range`)

  if (l.listing_type === 'move_in_ready') {
    const d = l.move_in_date
    out.push(!d || d.toLowerCase() === 'now' ? 'Move-in ready now' : `Move-in ready, available ${d}`)
  } else if (l.listing_type === 'under_construction') {
    out.push(l.move_in_date && l.move_in_date.toLowerCase() !== 'now' ? `Under construction, expected ${l.move_in_date}` : 'Under construction, so you can still choose finishes')
  } else {
    out.push('A to-be-built plan you can tailor')
  }

  const words = matchedNoteWords(prefs, l)
  if (words.length) out.push(`Matches what you asked for: ${words.slice(0, 3).join(', ')}`)

  if (l.incentives) out.push(`Builder offer: ${l.incentives.length > 80 ? l.incentives.slice(0, 77).trimEnd() + '…' : l.incentives}`)
  if (l.was_price != null && l.price != null && l.was_price > l.price) {
    out.push(`Price drop of ${fmtMoney(l.was_price - l.price)} from ${fmtMoney(l.was_price)}`)
  }
  if (l.baths != null && inRange(l.baths, prefs.baths)) out.push(rangeFit(l.baths, prefs.baths, 'baths'))

  const feats = (l.features ?? []).map(featureLabel).filter((f): f is string => !!f).slice(0, 3)
  if (feats.length) out.push(`Highlights: ${feats.join(', ')}`)

  if (out.length < 2 && l.builder) out.push(`Built by ${l.builder.name}${l.community ? ` in ${l.community.name}` : ''}`)
  return out.slice(0, 4)
}
