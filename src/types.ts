export type ListingType = 'move_in_ready' | 'under_construction' | 'plan'

export interface Parking {
  garage_spaces: number | null
  garage_type: string | null
  driveway: string | null
  assigned_spaces: number | null
  guest_parking: boolean | null
  ev_ready: boolean | null
  summary: string | null
}

export interface Builder {
  id: number
  name: string
  phone: string | null
  website: string | null
  tier: string | null
  rating: number | null
  rating_count: number | null
  /** 0–100 from Google ratings (volume-adjusted) and post-purchase complaints in reviews; null when not scored. */
  reliability_score?: number | null
  reliability_label?: string | null
  reliability_confidence?: string | null
  /** Attached at load time from builder_reviews.json (shared object per builder). */
  reviews?: BuilderReviews | null
}

/** What buyers say about a builder: one row of data/json/builder_reviews.json. */
export interface BuilderReviews {
  builder_id: number
  name: string
  rating: number
  ratings: number
  reliability: { score: number; label: string; confidence: string } | null
  summary: string | null
  pros: string[]
  cons: string[]
  common_issues: { issue: string; mentions: number }[]
  caveats: string[]
  recent: { stars: number; date: string; where: string; text: string }[]
}

export interface Community {
  id: number
  name: string
  city: string | null
  county: string | null
  zip: string | null
  lat: number | null
  lng: number | null
  image_url: string | null
  url: string | null
}

/** One row of data/json/listings.json. `null` means the builder site did not say. */
export interface Listing {
  id: number
  listing_type: ListingType
  home_type: string | null
  plan_name: string | null
  address: string | null
  city: string | null
  state: string | null
  zip: string | null
  lot: string | null
  lat: number | null
  lng: number | null
  /** Lot size in square feet. Not scraped yet, so absent from listings.json today. */
  lot_sqft?: number | null
  price: number | null
  was_price: number | null
  beds: number | null
  baths: number | null
  sqft: number | null
  stories: number | null
  parking: Parking | null
  move_in_date: string | null
  features: string[] | null
  incentives: string | null
  notes: string | null
  image_url: string | null
  url: string | null
  builder: Builder | null
  community: Community | null
}

export interface Range {
  min: number
  max: number
}

export type Decision = 'accept' | 'reject'

/** Where the buyer wants to live: a city and how far from it they would go. */
export interface SearchArea {
  city: string
  /** 0 means this city only. */
  radiusMiles: number
  /** City center, averaged from listing coordinates; null while the data has none. */
  lat: number | null
  lng: number | null
}

/** Match criteria, one per preference question. */
export type PriorityKey = 'budget' | 'location' | 'homeType' | 'beds' | 'baths' | 'sqft' | 'acreage' | 'stage' | 'nearby' | 'notes'
/** How much a criterion counts; 'must' also excludes homes that clearly miss it. */
export type Priority = 'low' | 'normal' | 'high' | 'must'
export type Strictness = 'relaxed' | 'balanced' | 'strict'

export interface Preferences {
  budget: Range
  area: SearchArea | null
  homeTypes: string[]
  beds: Range
  baths: Range
  sqft: Range
  /** Lot size in acres; set only when a chosen home type can have a yard. */
  acreage: Range | null
  stages: ListingType[]
  notes: string
  /** A missing key means 'normal'. */
  priorities: Partial<Record<PriorityKey, Priority>>
  /** How much credit near misses and unknown values get. */
  strictness: Strictness
  /** Location wishes read from `notes` by /api/nearby; null when the notes have none or were not read. */
  nearby?: NearbyIntent | null
}

export type NearbyKind = 'category' | 'brand' | 'place_type'

export interface NearbyPlace {
  name: string
  address: string | null
  lat: number
  lng: number
}

/** A point the buyer wants to live near ("the airport", "my office at SAS"). */
export interface NearbyAnchor {
  name: string
  label: string | null
  lat: number
  lng: number
  maxMiles: number | null
  maxMinutes: number | null
  source: 'landmark' | 'geocoded'
}

/** Something the buyer wants close to the home ("Trader Joe's nearby"), with every such place in the area. */
export interface NearbyWish {
  kind: NearbyKind
  query: string
  label: string
  maxMiles: number | null
  maxMinutes: number | null
  /** false for "ideally…": counts toward the score but never drops a home. */
  required: boolean
  places: NearbyPlace[]
}

export interface NearbyIntent {
  /** The notes text this was read from; a different text means it is stale. */
  notes: string
  anchors: NearbyAnchor[]
  wishes: NearbyWish[]
  /** Wishes that are not about location, left to keyword matching. */
  other: string[]
  warnings: string[]
}

/** An account kept in this browser. The password is stored only as a salted hash. */
export interface Account {
  name: string
  email: string
  /** Ten digits, no punctuation. */
  phone: string
  username: string
  passwordSalt: string
  passwordHash: string
}
