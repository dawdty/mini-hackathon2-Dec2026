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
}

export interface Community {
  id: number
  name: string
  city: string | null
  county: string | null
  zip: string | null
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

export interface Preferences {
  budget: Range
  cities: string[]
  homeTypes: string[]
  beds: Range
  baths: Range
  sqft: Range
  acreage?: Range
  stages: ListingType[]
  notes: string
}
