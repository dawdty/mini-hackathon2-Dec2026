-- New-construction home matching database (SQLite)
-- JSON columns hold arrays/objects as text (query with json_each / json_extract).

CREATE TABLE IF NOT EXISTS builders (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL UNIQUE,
  phone         TEXT,
  address       TEXT,
  website       TEXT,
  member_since  INTEGER,
  tier          TEXT,      -- production | semi_custom | custom | not_a_home_seller | unknown
  has_inventory INTEGER,
  lead_email    TEXT,      -- where buyer-lead notifications go (demo value)
  rating        REAL,      -- e.g. Google rating
  rating_count  INTEGER,
  review_summary TEXT,     -- AI summary of review themes
  source        TEXT DEFAULT 'hbawake.com directory',
  updated_at    TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS communities (
  id              INTEGER PRIMARY KEY,
  builder_id      INTEGER NOT NULL REFERENCES builders(id),
  name            TEXT NOT NULL,
  address         TEXT,
  city            TEXT,
  county          TEXT,
  state           TEXT DEFAULT 'NC',
  zip             TEXT,
  lat             REAL,
  lng             REAL,
  status          TEXT,
  home_types      TEXT,    -- JSON ["single_family","townhome"]
  price_from      INTEGER,
  price_to        INTEGER,
  hoa_monthly     REAL,
  homesite_size   TEXT,
  amenities       TEXT,    -- JSON ["pool","walking_trails"]
  parking         TEXT,    -- JSON {garage_spaces, garage_type, driveway, guest_parking, ev_ready, summary}
  assigned_schools TEXT,   -- JSON [{name, level}]  (from builder page)
  nearby_mentioned TEXT,   -- JSON ["Neuse River Trail", ...] (from builder page)
  differentiators TEXT,    -- JSON ["homesites up to 1.5 acres", ...]
  incentives      TEXT,
  notes           TEXT,    -- AI notes: facts that fit no column
  image_url       TEXT,
  url             TEXT,
  updated_at      TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (builder_id, name)
);

-- Floor plans (to-be-built product)
CREATE TABLE IF NOT EXISTS plans (
  id              INTEGER PRIMARY KEY,
  builder_id      INTEGER NOT NULL REFERENCES builders(id),
  plan_name       TEXT NOT NULL,
  community_names TEXT,    -- JSON
  home_type       TEXT,
  base_price      INTEGER,
  beds_min REAL, beds_max REAL, baths_min REAL, baths_max REAL,
  sqft_min INTEGER, sqft_max INTEGER,
  stories         REAL,
  parking         TEXT,    -- JSON
  primary_on_main INTEGER,
  multigen        INTEGER,
  features        TEXT,    -- JSON
  notes           TEXT,
  image_url       TEXT,
  url             TEXT,
  updated_at      TEXT DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (builder_id, plan_name)
);

-- Specific homes: move-in ready or under construction (and plan rows when a page lists plans as homes)
CREATE TABLE IF NOT EXISTS homes (
  id               INTEGER PRIMARY KEY,
  builder_id       INTEGER NOT NULL REFERENCES builders(id),
  community_id     INTEGER REFERENCES communities(id),
  listing_type     TEXT NOT NULL,   -- move_in_ready | under_construction | plan
  home_type        TEXT,            -- single_family | townhome | condo | apartment | duplex | villa
  plan_name        TEXT,
  address          TEXT,
  city             TEXT,
  state            TEXT,
  zip              TEXT,
  lot              TEXT,
  lat              REAL,
  lng              REAL,
  price            INTEGER,
  was_price        INTEGER,
  beds             REAL,
  baths            REAL,
  sqft             INTEGER,
  stories          REAL,
  parking          TEXT,            -- JSON
  primary_on_main  INTEGER,
  multigen         INTEGER,
  move_in_date     TEXT,
  hoa_monthly      REAL,
  features         TEXT,            -- JSON
  incentives       TEXT,
  notes            TEXT,
  image_url        TEXT,
  url              TEXT,
  source_page      TEXT,
  first_seen       TEXT DEFAULT CURRENT_TIMESTAMP,
  last_seen        TEXT DEFAULT CURRENT_TIMESTAMP,
  is_active        INTEGER DEFAULT 1,
  UNIQUE (builder_id, address, plan_name)
);

-- What's around a community (or a single home): schools, medical, grocery, parks...
CREATE TABLE IF NOT EXISTS nearby_places (
  id            INTEGER PRIMARY KEY,
  community_id  INTEGER REFERENCES communities(id),
  home_id       INTEGER REFERENCES homes(id),
  category      TEXT NOT NULL,   -- school | hospital | urgent_care | clinic | pharmacy | grocery | park | ...
  subtype       TEXT,            -- elementary/middle/high, emergency, ...
  name          TEXT,
  lat           REAL,
  lng           REAL,
  miles         REAL,            -- straight-line distance
  drive_minutes REAL,            -- estimated or routed
  source        TEXT,            -- openstreetmap | builder_page | google_places | nces
  source_id     TEXT,
  UNIQUE (community_id, home_id, category, name)
);

CREATE INDEX IF NOT EXISTS idx_homes_price  ON homes(price);
CREATE INDEX IF NOT EXISTS idx_homes_type   ON homes(listing_type);
CREATE INDEX IF NOT EXISTS idx_homes_active ON homes(is_active);
CREATE INDEX IF NOT EXISTS idx_nearby_comm  ON nearby_places(community_id, category);

CREATE TABLE IF NOT EXISTS scrape_runs (
  id          INTEGER PRIMARY KEY,
  builder_id  INTEGER REFERENCES builders(id),
  started_at  TEXT DEFAULT CURRENT_TIMESTAMP,
  pages       INTEGER,
  homes_found INTEGER,
  homes_new   INTEGER,
  tokens_used INTEGER,
  status      TEXT,
  error       TEXT
);
