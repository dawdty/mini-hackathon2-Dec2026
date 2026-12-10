# Home data for the frontend

Scraped from builder websites of the HBA Raleigh-Wake roster (December 10, 2026). No server is needed:
the JSON files are static, so the page can load them with `fetch()`.

| File | What it holds | Rows |
|---|---|---|
| `json/listings.json` | Specific homes: move-in ready or under construction. Builder and community are nested in each row. | 506 |
| `json/plans.json` | To-be-built floor plans, with builder nested | 111 |
| `json/communities.json` | Communities (neighborhoods), with builder nested and a count of active homes | 184 |
| `json/builders.json` | The 15 builders that have data | 15 |
| `json/meta.json` | When the export was made, and the row counts | – |
| `homes.db` | The same data as one SQLite database, for a backend or for sql.js in the browser | – |
| `schema.sql` | Table definitions of `homes.db` | – |

```js
const listings = await fetch('data/json/listings.json').then(r => r.json());
const matches = listings.filter(h => h.price <= 450000 && h.beds >= 3);
```

## One listing (`listings.json`)

```json
{
  "id": 47,
  "listing_type": "move_in_ready",
  "home_type": "townhome",
  "plan_name": "Seine",
  "address": "31 E Tiger Lily Trail",
  "city": "Clayton", "state": "NC", "zip": "27527",
  "lot": "Homesite 55",
  "lat": null, "lng": null,
  "price": 429212,
  "was_price": null,
  "beds": 4.0, "baths": 3.5, "sqft": 2593, "stories": 3.0,
  "parking": { "garage_spaces": 2.0, "garage_type": null, "driveway": null, "assigned_spaces": null,
               "guest_parking": null, "ev_ready": null, "summary": "2-car garage" },
  "primary_on_main": null,
  "multigen": null,
  "move_in_date": "now",
  "hoa_monthly": null,
  "features": ["end_unit"],
  "incentives": "5.25% rate drop; monthly payments as low as $3,028",
  "notes": "VIP price",
  "image_url": "https://media.carusohomes.com/46/2026/8/5/01-Front_Elevation.jpg?width=1920&height=1280&fit=bounds&ois=c7f464d",
  "url": "https://www.carusohomes.com/new-homes/nc/clayton/south-lake-townes-at-flowers-plantation/17534/31-e-tiger-lily-trail/1759037/",
  "first_seen": "2026-12-10T16:18:35+00:00",
  "last_seen": "2026-12-10T16:19:14+00:00",
  "is_active": true,
  "builder":   { "id": 38, "name": "Caruso Homes", "phone": "919-678-5698", "website": "https://www.carusohomes.com",
                 "tier": "production", "rating": null, "rating_count": null },
  "community": { "id": 19, "name": "South Lake Townes at Flowers Plantation", "city": "Clayton",
                 "county": "Johnston County", "zip": "27527", "lat": null, "lng": null, "hoa_monthly": null,
                 "amenities": null, "assigned_schools": null, "image_url": "https://media.carusohomes.com/...", "url": "https://www.carusohomes.com/..." }
}
```

## Fields and how often they are filled (of 506 listings)

| Field | Meaning | Filled |
|---|---|---|
| `listing_type` | `move_in_ready` (323), `under_construction` (181), `plan` (2) | all |
| `price` | Current asking price in USD | 425 |
| `was_price` | Earlier price, when the builder shows a discount | 101 |
| `beds`, `baths`, `sqft` | Size. Baths can be 2.5 | about 430 |
| `address`, `city`, `zip` | Street address | all (Eastwood rows have only a lot number) |
| `home_type` | `single_family` (243), `townhome` (91), `villa` (3) | 337 |
| `stories` | Number of floors | 159 |
| `parking` | Object; `summary` is ready to show ("2-car garage") | 313 |
| `move_in_date` | `"now"`, or a month or date as text ("March 2027") | 325 |
| `features` | Short tags: `screened_porch`, `flex_room`, `bonus_room`, `end_unit`, `corner_lot`… | 194 |
| `incentives` | Builder promotion text | 85 |
| `image_url` | Link to the builder's photo (we don't store image files) | 306 |
| `url` | The home's page on the builder site; use for "View on builder site" | 505 |
| `primary_on_main`, `multigen` | `true` / `false` / `null` (unknown) | 15 / 1 |
| `lat`, `lng`, `hoa_monthly` | Not filled yet | 0 |

`null` always means "the builder site did not say", never "no".

## Gaps by builder

- **Taylor Morrison** (74 homes): address and link only. No price, size or photo.
- **Pulte** (24 homes): no photos. **D.R. Horton**: 1 photo of 23 homes.
- **Smith Douglas**: 30 photos of 89 homes. **Lennar**: 30 of 50.
- **Eastwood Homes**: no street addresses, only lot numbers.
- No map coordinates or nearby places (schools, hospitals) yet.

For cards, fall back to `community.image_url` when a home has no `image_url`, and hide price or size when they are `null`.
