import { loadDecisions } from './prefs'
import type { Listing } from './types'

/** Home ids each account has ever accepted, including ones no longer in its ranked list. Read once, from storage. */
export function loadAccepts(usernames: string[]): Map<string, Set<number>> {
  const accepts = new Map<string, Set<number>>()
  for (const username of usernames) {
    const ids = new Set<number>()
    for (const [id, decision] of Object.entries(loadDecisions(username))) if (decision === 'accept') ids.add(Number(id))
    accepts.set(username, ids)
  }
  return accepts
}

export interface BuilderHome {
  listing: Listing
  /** Accounts that accepted this home. */
  matches: number
}

export interface BuilderGroup {
  /** Null for listings without a builder. */
  id: number | null
  name: string
  website: string | null
  homes: BuilderHome[]
  homesWithMatches: number
  /** Distinct accounts that accepted any of this builder's homes. */
  peopleMatched: number
}

export interface BuilderStats {
  groups: BuilderGroup[]
  /** Distinct accounts that accepted any listed home. */
  peopleMatched: number
  /** Distinct listed homes accepted by anyone. */
  homesMatched: number
}

/** Groups listings by builder with match counts, in one pass over listings × accounts. Builders without listings never appear. */
export function builderStats(listings: Listing[], accepts: Map<string, Set<number>>): BuilderStats {
  const groups = new Map<number | null, BuilderGroup & { people: Set<string> }>()
  const everyone = new Set<string>()
  let homesMatched = 0

  for (const listing of listings) {
    const key = listing.builder?.id ?? null
    let g = groups.get(key)
    if (!g) {
      g = {
        id: key,
        name: listing.builder?.name ?? 'Unknown builder',
        website: listing.builder?.website ?? null,
        homes: [],
        homesWithMatches: 0,
        peopleMatched: 0,
        people: new Set(),
      }
      groups.set(key, g)
    }
    let matches = 0
    for (const [username, ids] of accepts) {
      if (!ids.has(listing.id)) continue
      matches++
      g.people.add(username)
      everyone.add(username)
    }
    if (matches > 0) {
      g.homesWithMatches++
      homesMatched++
    }
    g.homes.push({ listing, matches })
  }

  const out = [...groups.values()].map(({ people, ...g }) => {
    g.peopleMatched = people.size
    g.homes.sort((a, b) => {
      if (a.matches !== b.matches) return b.matches - a.matches
      const pa = a.listing.price
      const pb = b.listing.price
      if (pa === pb) return 0
      if (pa == null) return 1
      if (pb == null) return -1
      return pa - pb
    })
    return g
  })
  out.sort((a, b) => b.peopleMatched - a.peopleMatched || a.name.localeCompare(b.name))
  return { groups: out, peopleMatched: everyone.size, homesMatched }
}
