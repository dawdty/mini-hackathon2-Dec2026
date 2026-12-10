import { haversineMiles, listingCoords } from './geo'
import type { Listing, NearbyIntent, Preferences } from './types'

/** An anchor without a stated limit ("near Duke") still has to be a reasonable commute. */
const DEFAULT_ANCHOR_MINUTES = 30

/** Rough suburban drive time: roads ~1.35× straight line, ~30 mph for short trips, ~45 mph for longer ones. */
export function estMinutes(miles: number): number {
  const road = miles * 1.35
  return Math.round((road / (road < 5 ? 30 : 45)) * 60 + 2)
}

const fmtMi = (mi: number) => (mi < 10 ? mi.toFixed(1) : String(Math.round(mi)))

export async function fetchNearby(notes: string, signal?: AbortSignal): Promise<NearbyIntent> {
  const res = await fetch('/api/nearby', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes }),
    signal,
  })
  const data = (await res.json().catch(() => null)) as (NearbyIntent & { error?: string }) | null
  if (!res.ok || !data || data.error) throw new Error(data?.error ?? `HTTP ${res.status}`)
  return data
}

/** The intent only counts while it was read from the notes as they are now. */
export function activeNearby(p: Preferences): NearbyIntent | null {
  const n = p.nearby
  return n && n.notes === p.notes.trim() && (n.anchors.length > 0 || n.wishes.length > 0) ? n : null
}

/** Notes text for keyword matching: once location wishes are handled by distance, only the rest is matched as words. */
export function keywordNotes(p: Preferences): string {
  return p.nearby && p.nearby.notes === p.notes.trim() ? p.nearby.other.join(' ') : p.notes
}

export interface NearbyFact {
  kind: 'anchor' | 'wish'
  /** "work", "RDU Airport", "Trader Joe's", "a hospital" */
  label: string
  /** The specific place, for wishes: "WakeMed Cary Hospital". */
  place: string | null
  miles: number
  minutes: number
  limitMiles: number | null
  limitMinutes: number | null
  within: boolean
  required: boolean
}

function within(miles: number, maxMiles: number | null, maxMinutes: number | null) {
  return (maxMiles == null || miles <= maxMiles) && (maxMinutes == null || estMinutes(miles) <= maxMinutes)
}

/** Distances from one listing to every anchor and to the nearest place of every wish; null without coordinates. */
export function nearbyFacts(intent: NearbyIntent, l: Listing): NearbyFact[] | null {
  const c = listingCoords(l)
  if (!c) return null
  const out: NearbyFact[] = []
  for (const a of intent.anchors) {
    const mi = haversineMiles(c.lat, c.lng, a.lat, a.lng)
    const limitMinutes = a.maxMiles == null && a.maxMinutes == null ? DEFAULT_ANCHOR_MINUTES : a.maxMinutes
    out.push({ kind: 'anchor', label: a.name, place: null, miles: mi, minutes: estMinutes(mi), limitMiles: a.maxMiles, limitMinutes, within: within(mi, a.maxMiles, limitMinutes), required: true })
  }
  for (const w of intent.wishes) {
    let best: { name: string; mi: number } | null = null
    for (const p of w.places) {
      const mi = haversineMiles(c.lat, c.lng, p.lat, p.lng)
      if (!best || mi < best.mi) best = { name: p.name, mi }
    }
    if (!best) continue
    out.push({ kind: 'wish', label: w.label, place: best.name, miles: best.mi, minutes: estMinutes(best.mi), limitMiles: w.maxMiles, limitMinutes: w.maxMinutes, within: within(best.mi, w.maxMiles, w.maxMinutes), required: w.required })
  }
  return out
}

/** 0–1: 1 when every wish is met; a miss fades to 0 at twice its limit. Nice-to-haves count half. `must`: any required miss is 0. */
export function nearbyFit(facts: NearbyFact[], must: boolean): number {
  let num = 0
  let den = 0
  for (const f of facts) {
    let fit = 1
    if (!f.within) {
      const over = f.limitMinutes != null && f.minutes > f.limitMinutes ? (f.minutes - f.limitMinutes) / f.limitMinutes : f.limitMiles != null ? (f.miles - f.limitMiles) / f.limitMiles : 0
      fit = Math.max(0, 1 - over)
      if (must && f.required) return 0
    }
    const w = f.required ? 1 : 0.5
    num += w * fit
    den += w
  }
  return den ? num / den : 1
}

/** Card reasons for the wishes this home meets, closest first. */
export function nearbyReasons(facts: NearbyFact[]): string[] {
  return facts
    .filter((f) => f.within)
    .map((f) =>
      f.kind === 'anchor'
        ? `About ${f.minutes} min to ${f.label} (${fmtMi(f.miles)} mi)`
        : `${f.place} is ${fmtMi(f.miles)} mi away${f.place && !f.place.toLowerCase().includes(f.label.replace(/^an? /, '').toLowerCase()) ? ` (${f.label.replace(/^an? /, '')})` : ''}`,
    )
}

/** Plain facts for the AI summary prompt, met or not, so it never has to guess distances. */
export function nearbyPromptFacts(facts: NearbyFact[]): string[] {
  return facts.map((f) => `${f.kind === 'anchor' ? f.label : `nearest ${f.label.replace(/^an? /, '')}: ${f.place}`} ${fmtMi(f.miles)} mi (~${f.minutes} min drive)${f.within ? '' : ', farther than the buyer wanted'}`)
}

/** One line for the summary: "Within 20 min of work · Trader Joe's within 3 mi (nice to have)". */
export function describeNearby(intent: NearbyIntent): string {
  const limit = (mi: number | null, min: number | null) => (min != null ? `${min} min` : mi != null ? `${mi} mi` : `${DEFAULT_ANCHOR_MINUTES} min`)
  return [
    ...intent.anchors.map((a) => `Within ${limit(a.maxMiles, a.maxMinutes)} of ${a.name}`),
    ...intent.wishes.map((w) => `${w.label.replace(/^a /, 'A ')} within ${limit(w.maxMiles, w.maxMinutes)}${w.required ? '' : ' (nice to have)'}`),
  ].join(' · ')
}
