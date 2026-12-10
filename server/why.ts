import { createHash } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Listing, Preferences } from '../src/types'

interface WhyEnv {
  OPENROUTER_API_KEY?: string
  OPENROUTER_MODEL?: string
}

const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5'
const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions'
const MAX_BODY = 64 * 1024

const SYSTEM_PROMPT = `You are a real-estate matchmaker. Given a buyer's preferences and one home's facts, explain why the home suits this buyer.
Return JSON only: {"reasons": ["...", "...", "..."]}
Rules: exactly 3 bullets; each at most 14 words; second person ("you"); concrete, using numbers and names from the facts; never invent facts that are not given; when the buyer's notes relate to the home, mention that fit.
"nearby" lists measured distances to places the buyer asked for: when present, one bullet should use them. Mention the builder's rating only if it is 4.3 or higher.`

const trim = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

/** Drop null/undefined/empty values so the prompt carries only known facts. */
function compact<T extends Record<string, unknown>>(o: T): Partial<T> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(o)) {
    if (v == null || v === '' || (Array.isArray(v) && v.length === 0)) continue
    out[k] = v
  }
  return out as Partial<T>
}

function compactListing(l: Listing) {
  return compact({
    plan_name: l.plan_name,
    home_type: l.home_type,
    listing_type: l.listing_type,
    city: l.city,
    community: l.community?.name,
    price: l.price,
    was_price: l.was_price,
    beds: l.beds,
    baths: l.baths,
    sqft: l.sqft,
    stories: l.stories,
    parking: l.parking?.summary,
    move_in_date: l.move_in_date,
    features: l.features,
    incentives: l.incentives ? trim(l.incentives, 160) : null,
    builder: l.builder?.name,
    builder_google_rating: l.builder?.rating != null ? `${l.builder.rating} from ${l.builder.rating_count} ratings` : null,
    builder_reliability: l.builder?.reliability_label ?? null,
  })
}

function compactPrefs(p: Preferences) {
  return compact({
    budget: p.budget,
    area: p.area ? { city: p.area.city, radiusMiles: p.area.radiusMiles } : null,
    acreage: p.acreage,
    homeTypes: p.homeTypes,
    beds: p.beds,
    baths: p.baths,
    sqft: p.sqft,
    stages: p.stages,
    notes: p.notes?.trim() ? trim(p.notes.trim(), 400) : null,
  })
}

/** Defensive parse: strips ``` fences, accepts {"reasons": [...]} or a bare array of strings. */
function parseReasons(text: string): string[] {
  const cleaned = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim()
  let data: unknown
  try {
    data = JSON.parse(cleaned)
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/)
    if (!m) throw new Error('model returned non-JSON output')
    data = JSON.parse(m[0])
  }
  const arr = Array.isArray(data) ? data : (data as { reasons?: unknown } | null)?.reasons
  if (!Array.isArray(arr)) throw new Error('model output has no reasons array')
  const reasons = arr.filter((r): r is string => typeof r === 'string').map((r) => r.trim()).filter(Boolean).slice(0, 4)
  if (reasons.length === 0) throw new Error('model returned no reasons')
  return reasons
}

class UpstreamError extends Error {}

async function callOpenRouter(key: string, model: string, userContent: string): Promise<string[]> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://localhost',
      'X-Title': 'Anewgo Home Match',
    },
    body: JSON.stringify({
      model,
      max_tokens: 220,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      // Haiku 5.5 reasons by default, which would eat the 220-token budget and return empty content.
      reasoning: { enabled: false },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
    }),
  })
  const raw = await res.text()
  if (!res.ok) throw new UpstreamError(`OpenRouter ${res.status}: ${trim(raw, 300)}`)
  let json: { choices?: { message?: { content?: string } }[]; usage?: { prompt_tokens?: number; completion_tokens?: number }; error?: { message?: string } }
  try {
    json = JSON.parse(raw)
  } catch {
    throw new UpstreamError('OpenRouter returned a non-JSON response')
  }
  if (json.error) throw new UpstreamError(`OpenRouter error: ${json.error.message ?? 'unknown'}`)
  console.log(`[why] ${model} prompt=${json.usage?.prompt_tokens ?? '?'} completion=${json.usage?.completion_tokens ?? '?'} tokens`)
  const content = json.choices?.[0]?.message?.content
  if (!content) throw new UpstreamError('OpenRouter returned no content')
  try {
    return parseReasons(content)
  } catch (e) {
    throw new UpstreamError((e as Error).message)
  }
}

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

/** Connect-style middleware for `POST /api/why`; everything else falls through to `next()`. */
export function createWhyHandler(env: WhyEnv) {
  const cache = new Map<string, string[]>()
  const inflight = new Map<string, Promise<string[]>>()

  return async function why(req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) {
    const path = (req.url ?? '').split('?')[0]
    if (path !== '/api/why') return next()
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return send(res, 405, { error: 'Method not allowed' })
    }

    const key = env.OPENROUTER_API_KEY?.trim()
    if (!key) return send(res, 503, { error: 'OPENROUTER_API_KEY not set' })
    const model = env.OPENROUTER_MODEL?.trim() || DEFAULT_MODEL

    let prefs: Preferences, listing: Listing
    let nearby: string[] | undefined
    try {
      const body = JSON.parse(await readBody(req)) as { prefs?: Preferences; listing?: Listing; nearby?: unknown }
      if (!body.prefs || !body.listing) throw new Error('prefs and listing are required')
      ;({ prefs, listing } = body)
      if (Array.isArray(body.nearby)) nearby = body.nearby.filter((x): x is string => typeof x === 'string').slice(0, 8).map((x) => trim(x, 140))
    } catch (e) {
      return send(res, 400, { error: (e as Error).message })
    }

    const user = JSON.stringify({ buyer: compactPrefs(prefs), home: compactListing(listing), ...(nearby?.length ? { nearby } : {}) })
    const id = createHash('sha256').update(model).update('\0').update(user).digest('hex')

    const hit = cache.get(id)
    if (hit) return send(res, 200, { reasons: hit, cached: true })

    let pending = inflight.get(id)
    const joined = !!pending
    if (!pending) {
      pending = callOpenRouter(key, model, user)
        .then((r) => {
          cache.set(id, r)
          return r
        })
        .finally(() => inflight.delete(id))
      inflight.set(id, pending)
    }

    try {
      const reasons = await pending
      send(res, 200, { reasons, cached: joined })
    } catch (e) {
      send(res, 502, { error: (e as Error).message })
    }
  }
}
