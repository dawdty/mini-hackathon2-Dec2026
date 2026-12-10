import type { Listing } from './types'

let cache: Promise<Listing[]> | null = null

/** Loads data/json/listings.json as a separate chunk, once. */
export function loadListings(): Promise<Listing[]> {
  if (!cache) {
    cache = import('../data/json/listings.json')
      .then((m) => m.default as unknown as Listing[])
      .catch((err) => {
        cache = null
        throw err
      })
  }
  return cache
}
