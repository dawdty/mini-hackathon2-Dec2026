import { distanceMiles, haversineMiles, listingCoords, withinArea } from './geo'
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

/** One fact on a home card: where it sits relative to the buyer's area or a place from their notes. */
export interface LocationChip {
  text: string
  /** true: meets the wish, false: misses it, null: unknown or no limit. */
  ok: boolean | null
  title: string
}

const bare = (label: string) => label.replace(/^an? /i, '')

function limitPhrase(f: NearbyFact): string | null {
  const parts: string[] = []
  if (f.limitMinutes != null) parts.push(`${f.limitMinutes} min`)
  if (f.limitMiles != null) parts.push(`${fmtMi(f.limitMiles)} mi`)
  return parts.length ? `within ${parts.join(' and ')}` : null
}

/** Chips for a home card: the chosen search area first, then each place from the notes, closest first. */
export function locationChips(prefs: Preferences, l: Listing): LocationChip[] {
  const out: LocationChip[] = []
  const area = prefs.area
  if (area) {
    const mi = distanceMiles(area, l)
    const ok = withinArea(area, l)
    if (mi != null) {
      const scope = area.radiusMiles > 0 ? `${ok === false ? 'Outside' : 'Inside'} your ${fmtMi(area.radiusMiles)} mi search radius.` : `${ok === false ? 'Outside' : 'In'} ${area.city}, this city only.`
      out.push({ text: `${fmtMi(mi)} mi from ${area.city}`, ok, title: `${fmtMi(mi)} mi from the center of ${area.city}. ${scope}` })
    } else if (ok != null) {
      out.push({ text: `${ok ? 'In' : 'Outside'} ${area.city}`, ok, title: `${ok ? 'In' : 'Outside'} ${area.city}${area.radiusMiles > 0 ? '' : ', this city only'}. Based on the city name: this home has no map location.` })
    }
  }

  const intent = activeNearby(prefs)
  const facts = intent && nearbyFacts(intent, l)
  if (facts) {
    facts.sort((a, b) => a.miles - b.miles)
    for (const f of facts) {
      const ask = limitPhrase(f)
      const where = `${fmtMi(f.miles)} mi (~${f.minutes} min)`
      const title =
        (f.kind === 'anchor' ? `${f.label}: ${where} away.` : `Nearest ${bare(f.label)}: ${f.place}, ${where}.`) +
        (ask ? ` You asked for ${ask}.` : '') +
        (f.required ? '' : ' (nice to have)')
      out.push({ text: f.kind === 'anchor' ? `~${f.minutes} min to ${f.label}` : `${f.place ?? bare(f.label)} · ${fmtMi(f.miles)} mi`, ok: f.within, title })
    }
  }
  return out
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
