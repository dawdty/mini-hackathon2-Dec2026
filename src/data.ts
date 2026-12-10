import type { BuilderReviews, Listing } from './types'

let cache: Promise<Listing[]> | null = null

/**
 * Loads data/json/listings.json as a separate chunk, once, and attaches each builder's review card
 * (data/json/builder_reviews.json) to `listing.builder.reviews`. One object per builder is shared, not copied.
 */
export function loadListings(): Promise<Listing[]> {
  if (!cache) {
    cache = Promise.all([import('../data/json/listings.json'), import('../data/json/builder_reviews.json')])
      .then(([l, r]) => {
        const listings = l.default as unknown as Listing[]
        const reviews = r.default as unknown as Record<string, BuilderReviews>
        for (const x of listings) if (x.builder) x.builder.reviews = reviews[String(x.builder.id)] ?? null
        return listings
      })
      .catch((err) => {
        cache = null
        throw err
      })
  }
  return cache
}
