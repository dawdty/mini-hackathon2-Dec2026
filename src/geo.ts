import type { Listing, SearchArea } from './types'

const EARTH_RADIUS_MILES = 3958.8
const rad = (deg: number) => (deg * Math.PI) / 180

/** Great-circle distance in miles. */
export function haversineMiles(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const dLat = rad(bLat - aLat)
  const dLng = rad(bLng - aLng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** The home's own coordinates, else its community's; null when neither is known. */
export function listingCoords(l: Listing): { lat: number; lng: number } | null {
  if (l.lat != null && l.lng != null) return { lat: l.lat, lng: l.lng }
  const c = l.community
  if (c && c.lat != null && c.lng != null) return { lat: c.lat, lng: c.lng }
  return null
}

/** Miles from the area's center to the listing, or null when either side has no coordinates. */
export function distanceMiles(area: SearchArea, l: Listing): number | null {
  const c = listingCoords(l)
  if (!c || area.lat == null || area.lng == null) return null
  return haversineMiles(area.lat, area.lng, c.lat, c.lng)
}

/**
 * Whether the listing is inside the search area; null when that is unknown.
 * Uses coordinates when both sides have them (radius 0 means the city only), otherwise city name equality.
 */
export function withinArea(area: SearchArea, l: Listing): boolean | null {
  if (l.city == null) {
    const d = area.radiusMiles > 0 ? distanceMiles(area, l) : null
    return d == null ? null : d <= area.radiusMiles
  }
  if (area.radiusMiles > 0) {
    const d = distanceMiles(area, l)
    if (d != null) return d <= area.radiusMiles
  }
  return l.city === area.city
}
