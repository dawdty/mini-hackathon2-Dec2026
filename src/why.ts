import { useEffect, useMemo, useState } from 'react'
import { explainMatch } from './match'
import { activeNearby, nearbyFacts, nearbyPromptFacts } from './nearby'
import type { Listing, Preferences } from './types'

export type WhyStatus = 'loading' | 'ai' | 'fallback'

/** Set once the server reports no API key, so the session stops asking. */
let unavailable = false
/** Requests started without an abort signal (prefetch), shared with the hook so a swipe never duplicates them. */
const inflight = new Map<string, Promise<string[]>>()

function hash(s: string): string {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return (h >>> 0).toString(36)
}

const cacheKey = (prefsHash: string, l: Listing) => `why:v2:${l.id}:${prefsHash}`

function nearbyLines(prefs: Preferences, l: Listing): string[] | undefined {
  const intent = activeNearby(prefs)
  const facts = intent && nearbyFacts(intent, l)
  return facts?.length ? nearbyPromptFacts(facts) : undefined
}

function readCache(key: string): string[] | null {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null')
    return Array.isArray(v) && v.length > 0 && v.every((r) => typeof r === 'string') ? v : null
  } catch {
    return null
  }
}

function writeCache(key: string, reasons: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(reasons))
  } catch {
    // Storage full or blocked: the server-side cache still keeps repeat calls free.
  }
}

export async function fetchWhy(prefs: Preferences, listing: Listing, signal?: AbortSignal): Promise<string[]> {
  const res = await fetch('/api/why', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // The place lists and review text stay out of the request: the server gets the measured distances instead.
    body: JSON.stringify({
      prefs: { ...prefs, nearby: undefined },
      listing: { ...listing, builder: listing.builder && { ...listing.builder, reviews: undefined } },
      nearby: nearbyLines(prefs, listing),
    }),
    signal,
  })
  if (res.status === 503) unavailable = true
  const data = (await res.json().catch(() => null)) as { reasons?: string[]; error?: string } | null
  if (!res.ok || !data?.reasons?.length) throw new Error(data?.error ?? `HTTP ${res.status}`)
  return data.reasons
}

/** Warm the cache for a listing the user has not reached yet. Failures are silent: the card falls back to rules. */
export function prefetchWhy(prefs: Preferences, listing: Listing) {
  const key = cacheKey(hash(JSON.stringify(prefs)), listing)
  if (unavailable || inflight.has(key) || readCache(key)) return
  const p = fetchWhy(prefs, listing).then((r) => {
    writeCache(key, r)
    return r
  })
  inflight.set(key, p)
  p.catch(() => {}).finally(() => inflight.delete(key))
}

interface Outcome {
  key: string
  reasons: string[] | null
}

/**
 * LLM-written reasons for a listing. Shows the rule-based bullets while the model answers
 * (or when it is unavailable); a stored answer is returned immediately at zero token cost.
 */
export function useWhy(prefs: Preferences, listing: Listing | undefined): { reasons: string[]; status: WhyStatus } {
  const prefsHash = useMemo(() => hash(JSON.stringify(prefs)), [prefs])
  const key = listing ? cacheKey(prefsHash, listing) : null
  const fallback = useMemo(() => (listing ? explainMatch(prefs, listing) : []), [prefs, listing])
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const cached = useMemo(() => (key ? readCache(key) : null), [key])

  useEffect(() => {
    if (!key || !listing || cached) return
    if (unavailable) {
      setOutcome({ key, reasons: null })
      return
    }
    const ctrl = new AbortController()
    const pending = inflight.get(key) ?? fetchWhy(prefs, listing, ctrl.signal).then((r) => (writeCache(key, r), r))
    pending.then(
      (reasons) => !ctrl.signal.aborted && setOutcome({ key, reasons }),
      () => !ctrl.signal.aborted && setOutcome({ key, reasons: null }),
    )
    return () => ctrl.abort()
    // `key` encodes the listing id and the prefs hash, so it is the only real dependency.
  }, [key])

  if (cached) return { reasons: cached, status: 'ai' }
  if (outcome && outcome.key === key) {
    return outcome.reasons ? { reasons: outcome.reasons, status: 'ai' } : { reasons: fallback, status: 'fallback' }
  }
  return { reasons: fallback, status: key && !unavailable ? 'loading' : 'fallback' }
}
