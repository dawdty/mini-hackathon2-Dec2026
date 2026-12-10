import { distanceMiles, withinArea } from './geo'
import type { Listing, ListingType, Preferences, Range } from './types'

const inRange = (v: number, r: Range) => v >= r.min && v <= r.max

/** 1 at the middle of the range, 0.6 at its edges. */
function centrality(v: number, r: Range): number {
  const half = (r.max - r.min) / 2
  if (half <= 0) return 1
  return 1 - 0.4 * Math.min(1, Math.abs(v - (r.min + r.max) / 2) / half)
}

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
  if (!prefs.notes.trim()) return []
  const h = haystack(l)
  return noteWords(prefs.notes).filter((w) => h.includes(w))
}

const SQFT_PER_ACRE = 43_560

/** Lot size in acres, or null when the lot size is not known. */
export function listingAcres(l: Listing): number | null {
  return typeof l.lot_sqft === 'number' ? l.lot_sqft / SQFT_PER_ACRE : null
}

/** True when a known value violates the preferences. Unknown (null) values never disqualify. */
function excluded(prefs: Preferences, l: Listing): boolean {
  if (l.price != null && !inRange(l.price, prefs.budget)) return true
  if (l.beds != null && !inRange(l.beds, prefs.beds)) return true
  if (l.baths != null && !inRange(l.baths, prefs.baths)) return true
  if (l.sqft != null && !inRange(l.sqft, prefs.sqft)) return true
  if (prefs.area && withinArea(prefs.area, l) === false) return true
  const acres = listingAcres(l)
  if (prefs.acreage && acres != null && !inRange(acres, prefs.acreage)) return true
  if (l.home_type != null && prefs.homeTypes.length && !prefs.homeTypes.includes(l.home_type)) return true
  if (prefs.stages.length && !prefs.stages.includes(l.listing_type)) return true
  return false
}

/** Higher is better; 0 for a listing with nothing known to match. Known-and-fitting values earn points, null earns none. */
export function scoreListing(prefs: Preferences, l: Listing): number {
  let s = 0
  if (l.price != null) s += 25 * centrality(l.price, prefs.budget)
  if (l.beds != null) s += 15 * centrality(l.beds, prefs.beds)
  if (l.baths != null) s += 10 * centrality(l.baths, prefs.baths)
  if (l.sqft != null) s += 15 * centrality(l.sqft, prefs.sqft)
  if (prefs.area && withinArea(prefs.area, l) === true) s += 10
  const acres = listingAcres(l)
  if (prefs.acreage && acres != null) s += 5 * centrality(acres, prefs.acreage)
  if (l.home_type != null && prefs.homeTypes.includes(l.home_type)) s += 10
  if (prefs.stages.includes(l.listing_type)) s += 5
  s += Math.min(10, matchedNoteWords(prefs, l).length * 4)
  if (l.incentives) s += 2
  return s
}

/** Listings that do not conflict with the preferences, best first; ties put homes with a photo first. */
export function rankListings(prefs: Preferences, listings: Listing[]): Listing[] {
  return listings
    .filter((l) => !excluded(prefs, l))
    .map((l) => ({ l, s: scoreListing(prefs, l), img: hasImage(l) ? 1 : 0 }))
    .sort((a, b) => b.s - a.s || b.img - a.img || a.l.id - b.l.id)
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
