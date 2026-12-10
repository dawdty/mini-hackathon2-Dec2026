import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { join } from 'node:path'
import { CATEGORY_LABEL, LANDMARKS } from '../src/nearbyData'
import type { NearbyAnchor, NearbyIntent, NearbyKind, NearbyPlace, NearbyWish } from '../src/types'

/**
 * POST /api/nearby {notes} -> NearbyIntent
 *
 * Reads the buyer's "additional needs or wants" text for location wishes and turns them into points:
 *   1. LLM (OpenRouter) extracts anchors ("near the airport", "20 min from SAS") and places to be near
 *      ("Trader Joe's nearby", "hospital within 15 min"). It never produces coordinates.
 *   2. Anchors -> lat/lng: landmark table, else Google Geocoding, else Google Places, else US Census.
 *   3. Places -> every branch / place of that kind in the area:
 *        category (school, hospital, grocery...)  OpenStreetMap Overpass, Google Places if Overpass is busy
 *        brand (Trader Joe's, Costco...)          Google Places Text Search, names must contain the brand
 *        place_type (gym, coffee shop...)         Google Places Text Search
 * The browser then measures each listing against these points (src/nearby.ts), so ranking stays client-side.
 * Lookups are cached in memory and in .cache/nearby (30 days), so a repeat search costs no API calls.
 */

interface NearbyEnv {
  OPENROUTER_API_KEY?: string
  OPENROUTER_MODEL?: string
  GOOGLE_MAPS_API_KEY?: string
}

const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5'
const MAX_BODY = 16 * 1024
const CACHE_DIR = join(process.cwd(), '.cache', 'nearby')
const CACHE_DAYS = 30
const UA = { 'User-Agent': 'anewgo-home-match/0.1 (hackathon prototype)' }
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
/** "Trader Joe's nearby" with no number. */
const DEFAULT_NEAR_MILES = 3

/** OpenStreetMap tag filters per category; the Google query is the fallback when Overpass is down. */
const CATEGORIES: Record<string, { osm: string[]; google: string }> = {
  school: { osm: ['nwr["amenity"="school"]'], google: 'school' },
  preschool: { osm: ['nwr["amenity"="kindergarten"]', 'nwr["amenity"="childcare"]'], google: 'daycare preschool' },
  college: { osm: ['nwr["amenity"~"^(college|university)$"]'], google: 'college university' },
  hospital: { osm: ['nwr["amenity"="hospital"]'], google: 'hospital emergency room' },
  urgent_care: { osm: ['nwr["healthcare"="urgent_care"]', 'nwr["amenity"="clinic"]'], google: 'urgent care' },
  clinic: { osm: ['nwr["amenity"~"^(clinic|doctors)$"]'], google: 'medical clinic' },
  pharmacy: { osm: ['nwr["amenity"="pharmacy"]'], google: 'pharmacy' },
  grocery: { osm: ['nwr["shop"="supermarket"]'], google: 'grocery store' },
  park: { osm: ['nwr["leisure"="park"]["name"]'], google: 'park' },
  fire_station: { osm: ['nwr["amenity"="fire_station"]'], google: 'fire station' },
}

const SYSTEM_PROMPT = `You read a home buyer's free-text wishes (Raleigh-Durham / Triangle, North Carolina) and pull out ONLY location wishes. Return JSON only:
{"anchors": [...], "near": [...], "other": [...]}
anchors: places the buyer wants to live NEAR (work, family, airport, a university, an address):
  {"text": str, "label": str|null, "max_miles": number|null, "max_minutes": number|null}
  - If the place is one of these landmark keys, put the KEY as text: ${Object.entries(LANDMARKS).map(([k, v]) => `${k} = ${v.name}`).join('; ')}
  - "the airport" = rdu. "downtown" with no city = downtown_raleigh.
  - Otherwise write the place as a map search needs it, adding "NC" ("SAS Institute, Cary NC"). label is a short name like "work" or "Mom's house" when given.
near: things the buyer wants close to the HOME, wherever it is:
  {"kind": "category"|"brand"|"place_type", "query": str, "max_miles": number|null, "max_minutes": number|null, "required": bool}
  - kind "category" ONLY with one of: ${Object.keys(CATEGORIES).join(', ')} ("schools" -> school, "daycare" -> preschool, "ER" -> hospital, "grocery store"/"supermarket" -> grocery)
  - kind "brand" for a named chain or store ("Trader Joe's", "Costco", "Whole Foods", "Target").
  - kind "place_type" for any other kind of place ("gym", "coffee shop", "library", "golf course").
  - No number given ("nearby", "close to"): leave max_miles and max_minutes null. required=false for "ideally", "bonus", "would be nice", "prefer".
other: short strings for every wish that is NOT about location ("big backyard", "first-floor primary").
Never guess numbers the buyer did not give. If there are no location wishes, return empty anchors and near.`

const trim = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
const norm = (s: string) => s.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9]/g, '')
const rad = (d: number) => (d * Math.PI) / 180
function miles(aLat: number, aLng: number, bLat: number, bLng: number) {
  const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2
  return 2 * 3958.8 * Math.asin(Math.min(1, Math.sqrt(h)))
}

// ---------- cache: memory + small JSON files ----------

const memory = new Map<string, unknown>()

function cacheGet<T>(kind: string, key: string): T | undefined {
  const id = `${kind}:${key}`
  if (memory.has(id)) return memory.get(id) as T
  const file = join(CACHE_DIR, kind, createHash('sha1').update(key).digest('hex').slice(0, 16) + '.json')
  try {
    if (Date.now() - statSync(file).mtimeMs > CACHE_DAYS * 86_400_000) return undefined
    const v = JSON.parse(readFileSync(file, 'utf8')) as T
    memory.set(id, v)
    return v
  } catch {
    return undefined
  }
}

function cachePut(kind: string, key: string, value: unknown) {
  memory.set(`${kind}:${key}`, value)
  try {
    const dir = join(CACHE_DIR, kind)
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, createHash('sha1').update(key).digest('hex').slice(0, 16) + '.json'), JSON.stringify(value))
  } catch {
    // read-only disk: the memory cache still works
  }
}

// ---------- the search area: every located listing + ~10 miles ----------

type Box = [south: number, west: number, north: number, east: number]

function listingBox(): Box {
  const rows = JSON.parse(readFileSync(join(process.cwd(), 'data/json/listings.json'), 'utf8')) as { lat: number | null; lng: number | null }[]
  let [s, w, n, e] = [90, 180, -90, -180]
  for (const r of rows) {
    if (r.lat == null || r.lng == null) continue
    s = Math.min(s, r.lat)
    n = Math.max(n, r.lat)
    w = Math.min(w, r.lng)
    e = Math.max(e, r.lng)
  }
  const pad = 0.15
  return s > n ? [35.3, -79.3, 36.3, -78.2] : [s - pad, w - pad, n + pad, e + pad]
}

// ---------- outside services ----------

class UpstreamError extends Error {}

async function llmExtract(env: NearbyEnv, notes: string) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.OPENROUTER_API_KEY!.trim()}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost',
      'X-Title': 'Anewgo Home Match',
    },
    body: JSON.stringify({
      model: env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL,
      max_tokens: 500,
      temperature: 0,
      response_format: { type: 'json_object' },
      reasoning: { enabled: false },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: notes },
      ],
    }),
  })
  const raw = await res.text()
  if (!res.ok) throw new UpstreamError(`OpenRouter ${res.status}: ${trim(raw, 300)}`)
  const json = JSON.parse(raw) as { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number } }
  console.log(`[nearby] prompt=${json.usage?.prompt_tokens ?? '?'} completion=${json.usage?.completion_tokens ?? '?'} tokens`)
  const content = (json.choices?.[0]?.message?.content ?? '').replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '')
  const m = content.match(/\{[\s\S]*\}/)
  if (!m) throw new UpstreamError('model returned non-JSON output')
  return JSON.parse(m[0]) as { anchors?: unknown[]; near?: unknown[]; other?: unknown[] }
}

const num = (v: unknown) => (typeof v === 'number' && v > 0 && v < 500 ? v : null)
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 120) : null)

async function googleGeocode(key: string, text: string): Promise<[number, number] | null> {
  const cached = cacheGet<[number, number] | null>('geocode', text)
  if (cached !== undefined) return cached
  const u = new URL('https://maps.googleapis.com/maps/api/geocode/json')
  u.search = new URLSearchParams({ address: text, key, region: 'us', components: 'country:US' }).toString()
  const body = (await (await fetch(u)).json()) as { status: string; results?: { types: string[]; partial_match?: boolean; geometry: { location: { lat: number; lng: number } } }[] }
  if (body.status !== 'OK' && body.status !== 'ZERO_RESULTS') throw new UpstreamError(`Google Geocoding: ${body.status}`)
  const r = body.results?.[0]
  const coarse = !r || r.types.every((t) => ['locality', 'political', 'postal_code', 'administrative_area_level_1', 'administrative_area_level_2', 'country'].includes(t))
  const hit: [number, number] | null = r && !coarse && !r.partial_match ? [r.geometry.location.lat, r.geometry.location.lng] : null
  cachePut('geocode', text, hit)
  return hit
}

async function googleText(key: string, query: string, box: Box, pages: number): Promise<NearbyPlace[]> {
  const ck = `${query}|${box.join(',')}|${pages}`
  const cached = cacheGet<NearbyPlace[]>('places', ck)
  if (cached) return cached
  const out: NearbyPlace[] = []
  let token: string | undefined
  for (let i = 0; i < pages; i++) {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,nextPageToken' },
      body: JSON.stringify({
        textQuery: query,
        pageSize: 20,
        ...(token ? { pageToken: token } : {}),
        locationRestriction: { rectangle: { low: { latitude: box[0], longitude: box[1] }, high: { latitude: box[2], longitude: box[3] } } },
      }),
    })
    if (!res.ok) throw new UpstreamError(`Google Places ${res.status}: ${trim(await res.text(), 200)}`)
    const data = (await res.json()) as { places?: { displayName: { text: string }; formattedAddress?: string; location: { latitude: number; longitude: number } }[]; nextPageToken?: string }
    for (const p of data.places ?? []) out.push({ name: p.displayName.text, address: p.formattedAddress ?? null, lat: p.location.latitude, lng: p.location.longitude })
    token = data.nextPageToken
    if (!token) break
  }
  cachePut('places', ck, out)
  return out
}

async function overpass(category: string, box: Box): Promise<NearbyPlace[]> {
  const ck = `${category}|${box.join(',')}`
  const cached = cacheGet<NearbyPlace[]>('osm', ck)
  if (cached) return cached
  const bbox = box.map((x) => x.toFixed(4)).join(',')
  const q = `[out:json][timeout:90];(${CATEGORIES[category].osm.map((f) => `${f}(${bbox});`).join('')});out center tags;`
  let last = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(OVERPASS[attempt % OVERPASS.length], { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ data: q }), signal: AbortSignal.timeout(60_000) })
      if (res.ok) {
        const els = ((await res.json()) as { elements: { lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] }).elements
        const out: NearbyPlace[] = []
        for (const el of els) {
          const t = el.tags ?? {}
          const name = t.name ?? t.brand
          const lat = el.lat ?? el.center?.lat
          const lng = el.lon ?? el.center?.lon
          if (!name || lat == null || lng == null) continue
          const urgent = t.healthcare === 'urgent_care' || /urgent care/i.test(name)
          if ((category === 'urgent_care' && !urgent) || (category === 'clinic' && urgent)) continue
          out.push({ name, address: null, lat, lng })
        }
        cachePut('osm', ck, out)
        return out
      }
      last = `HTTP ${res.status}`
    } catch (e) {
      last = (e as Error).name
    }
    await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)))
  }
  throw new UpstreamError(`OpenStreetMap is busy (${last})`)
}

/** One store = one place: "Costco Gas Station", "Costco Pharmacy"... sit at the same site. */
function mergeClose(places: NearbyPlace[], within = 0.25): NearbyPlace[] {
  const kept: NearbyPlace[] = []
  for (const p of [...places].sort((a, b) => a.name.length - b.name.length)) {
    if (kept.every((k) => miles(p.lat, p.lng, k.lat, k.lng) > within)) kept.push({ ...p, lat: +p.lat.toFixed(5), lng: +p.lng.toFixed(5) })
  }
  return kept
}

async function resolveAnchor(env: NearbyEnv, raw: Record<string, unknown>): Promise<NearbyAnchor | string> {
  const text = str(raw.text)
  if (!text) return 'an anchor without a place name'
  const base = { label: str(raw.label), maxMiles: num(raw.max_miles), maxMinutes: num(raw.max_minutes) }
  const lm = LANDMARKS[text.toLowerCase().replace(/\s+/g, '_')]
  if (lm) return { ...base, name: base.label ?? lm.name, lat: lm.lat, lng: lm.lng, source: 'landmark' }
  const key = env.GOOGLE_MAPS_API_KEY?.trim()
  let hit = key ? await googleGeocode(key, text) : null
  if (!hit && key) {
    const p = (await googleText(key, text, [35.0, -80.0, 36.6, -77.8], 1))[0]
    if (p) hit = [p.lat, p.lng]
  }
  if (!hit) {
    const u = new URL('https://geocoding.geo.census.gov/geocoder/locations/onelineaddress')
    u.search = new URLSearchParams({ address: text, benchmark: 'Public_AR_Current', format: 'json' }).toString()
    const m = ((await (await fetch(u, { headers: UA })).json()) as { result?: { addressMatches?: { coordinates: { x: number; y: number } }[] } }).result?.addressMatches?.[0]
    if (m) hit = [m.coordinates.y, m.coordinates.x]
  }
  return hit ? { ...base, name: base.label ?? text.replace(/,?\s*NC$/i, ''), lat: hit[0], lng: hit[1], source: 'geocoded' } : `couldn't find “${text}” on the map`
}

async function resolveWish(env: NearbyEnv, raw: Record<string, unknown>, box: Box): Promise<{ wish: NearbyWish; warning?: string } | string> {
  let kind = raw.kind as NearbyKind
  const query = str(raw.query)
  if (!query || !['category', 'brand', 'place_type'].includes(kind)) return 'a place wish the model could not classify'
  if (kind === 'category' && !CATEGORIES[query]) kind = 'place_type'
  const maxMiles = num(raw.max_miles)
  const maxMinutes = num(raw.max_minutes)
  const wish = {
    kind,
    query,
    label: kind === 'category' ? CATEGORY_LABEL[query] ?? query : query,
    maxMiles: maxMiles ?? (maxMinutes == null ? DEFAULT_NEAR_MILES : null),
    maxMinutes,
    required: raw.required !== false,
  }
  const key = env.GOOGLE_MAPS_API_KEY?.trim()
  let places: NearbyPlace[]
  let warning: string | undefined
  if (kind === 'category') {
    try {
      places = await overpass(query, box)
    } catch (e) {
      if (!key) throw e
      places = await googleText(key, CATEGORIES[query].google, box, 3)
      warning = `${(e as Error).message}; used Google for ${wish.label} (up to 60 places, may miss some)`
    }
  } else {
    if (!key) return `“${query}” needs GOOGLE_MAPS_API_KEY on the server`
    places = await googleText(key, query, box, 3)
    if (kind === 'brand') places = places.filter((p) => norm(p.name).includes(norm(query)))
  }
  return { wish: { ...wish, places: mergeClose(places) }, warning }
}

export async function resolveNearby(env: NearbyEnv, notes: string, box: Box): Promise<NearbyIntent> {
  const parsed = await llmExtract(env, notes)
  const warnings: string[] = []
  const anchors: NearbyAnchor[] = []
  for (const a of (parsed.anchors ?? []).slice(0, 3)) {
    const r = await resolveAnchor(env, a as Record<string, unknown>)
    if (typeof r === 'string') warnings.push(r)
    else anchors.push(r)
  }
  const wishes: NearbyWish[] = []
  for (const n of (parsed.near ?? []).slice(0, 4)) {
    const r = await resolveWish(env, n as Record<string, unknown>, box)
    if (typeof r === 'string') warnings.push(r)
    else {
      wishes.push(r.wish)
      if (r.warning) warnings.push(r.warning)
      if (r.wish.places.length === 0) warnings.push(`no ${r.wish.label} found in the area`)
    }
  }
  const other = (parsed.other ?? []).map(str).filter((s): s is string => !!s).slice(0, 6)
  return { notes, anchors, wishes, other, warnings }
}

// ---------- middleware ----------

async function readBody(req: IncomingMessage): Promise<string> {
  let size = 0
  const chunks: Buffer[] = []
  for await (const c of req as AsyncIterable<Buffer>) {
    size += c.length
    if (size > MAX_BODY) throw new Error('request body too large')
    chunks.push(c)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

/** Connect-style middleware for `POST /api/nearby`; everything else falls through to `next()`. */
export function createNearbyHandler(env: NearbyEnv) {
  let box: Box | null = null
  const inflight = new Map<string, Promise<NearbyIntent>>()

  return async function nearby(req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) {
    if ((req.url ?? '').split('?')[0] !== '/api/nearby') return next()
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return send(res, 405, { error: 'Method not allowed' })
    }
    if (!env.OPENROUTER_API_KEY?.trim()) return send(res, 503, { error: 'OPENROUTER_API_KEY not set' })

    let notes: string
    try {
      notes = String((JSON.parse(await readBody(req)) as { notes?: unknown }).notes ?? '').trim().slice(0, 600)
      if (!notes) throw new Error('notes is required')
    } catch (e) {
      return send(res, 400, { error: (e as Error).message })
    }

    box ??= listingBox()
    const ck = notes.toLowerCase().replace(/\s+/g, ' ')
    const hit = cacheGet<NearbyIntent>('intent', ck)
    if (hit) return send(res, 200, { ...hit, notes })
    let pending = inflight.get(ck)
    if (!pending) {
      pending = resolveNearby(env, notes, box)
        .then((r) => (cachePut('intent', ck, r), r))
        .finally(() => inflight.delete(ck))
      inflight.set(ck, pending)
    }
    try {
      send(res, 200, await pending)
    } catch (e) {
      send(res, e instanceof UpstreamError ? 502 : 500, { error: (e as Error).message })
    }
  }
}
