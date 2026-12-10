import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Listing } from '../types'
import type { LocationChip } from '../nearby'
import { STAGE_LABEL, fmtMoney, fmtNum } from '../match'
import type { MatchScore } from '../match'
import { humanize } from '../prefs'
import { homeTypeLabel } from '../options'

interface Props {
  listing: Listing
  /** "Why this is a great home for you" bullets; omit to hide the block. */
  reasons?: string[]
  /** 'ai' shows the sparkle; 'loading' dims the rule-based bullets while the summary is written. */
  reasonsStatus?: 'loading' | 'ai' | 'fallback'
  /** 0–100 preference match shown right of the name. */
  match?: MatchScore
  /** Where the home sits relative to the buyer's area and the places in their notes. */
  location?: LocationChip[]
  compact?: boolean
  /** Makes the whole card open details (grid cards). */
  onOpen?: () => void
  /** Show the full listing details (modal). */
  detail?: boolean
  /** Optional card-level actions shown below the listing details. */
  actions?: ReactNode
  className?: string
  style?: CSSProperties
}

const NO_STREET = /no street address/i

function HouseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10M10 19.5v-5h4v5" />
    </svg>
  )
}

const COMPACT_CHIPS = 2

function PinIcon() {
  return (
    <svg className="home-loc-pin" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 14.5s4.5-4 4.5-8a4.5 4.5 0 0 0-9 0c0 4 4.5 8 4.5 8Z" />
      <circle cx="8" cy="6.5" r="1.6" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-6.5" />
    </svg>
  )
}

function LocationChips({ chips, compact }: { chips: LocationChip[]; compact?: boolean }) {
  if (chips.length === 0) return null
  const shown = compact ? chips.slice(0, COMPACT_CHIPS) : chips
  const extra = chips.length - shown.length
  return (
    <ul className="home-loc" aria-label="Location">
      <li className="home-loc-icon" aria-hidden="true">
        <PinIcon />
      </li>
      {shown.map((c) => (
        <li key={c.text} title={c.title} data-ok={c.ok === null ? 'unknown' : String(c.ok)}>
          {c.ok === true && <CheckIcon />}
          {c.text}
        </li>
      ))}
      {extra > 0 && (
        <li className="home-loc-more" title={chips.slice(COMPACT_CHIPS).map((c) => c.text).join(' · ')} data-ok="unknown">
          +{extra}
        </li>
      )}
    </ul>
  )
}

function HomeDetail({ l }: { l: Listing }) {
  const rows: [string, ReactNode][] = []
  if (l.price != null) {
    rows.push([
      'Price',
      <>
        {fmtMoney(l.price)}
        {l.was_price != null && l.was_price > l.price && <> (was {fmtMoney(l.was_price)})</>}
      </>,
    ])
  }
  if (l.beds != null) rows.push(['Beds', fmtNum(l.beds)])
  if (l.baths != null) rows.push(['Baths', fmtNum(l.baths)])
  if (l.sqft != null) rows.push(['Sq ft', l.sqft.toLocaleString('en-US')])
  if (l.stories != null) rows.push(['Stories', fmtNum(l.stories)])
  if (l.home_type) rows.push(['Home type', homeTypeLabel(l.home_type)])
  rows.push(['Stage', STAGE_LABEL[l.listing_type]])
  if (l.move_in_date) rows.push(['Move-in date', l.move_in_date])
  if (l.lot) rows.push(['Lot', l.lot])
  if (l.community) {
    const c = l.community
    rows.push(['Community', [c.name, c.city, c.county, c.zip].filter(Boolean).join(', ')])
  }
  if (l.parking?.summary) rows.push(['Parking', l.parking.summary])
  if (l.builder) {
    const b = l.builder
    rows.push([
      'Builder',
      <>
        {b.name}
        {b.phone && (
          <>
            {' · '}
            <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{b.phone}</a>
          </>
        )}
        {b.rating != null && <> · {fmtNum(b.rating)}★{b.rating_count != null && ` (${b.rating_count})`}</>}
      </>,
    ])
  }

  const links: { href: string; label: string }[] = []
  for (const [href, label] of [
    [l.url, 'View on builder site'],
    [l.community?.url, 'Community page'],
    [l.builder?.website, 'Builder website'],
  ] as const) {
    if (href && !links.some((x) => x.href === href)) links.push({ href, label })
  }

  return (
    <div className="home-detail">
      <dl className="facts home-facts">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {l.features && l.features.length > 0 && (
        <div>
          <h4 className="home-sec">Features</h4>
          <div className="tags">
            {l.features.map((f) => (
              <span className="tag" key={f}>{humanize(f)}</span>
            ))}
          </div>
        </div>
      )}
      {l.incentives && (
        <div>
          <h4 className="home-sec">Incentives</h4>
          <p>{l.incentives}</p>
        </div>
      )}
      {l.notes && (
        <div>
          <h4 className="home-sec">Notes</h4>
          <p>{l.notes}</p>
        </div>
      )}
      {links.length > 0 && (
        <div className="home-links">
          {links.map((x) => (
            <a key={x.href} className="btn" href={x.href} target="_blank" rel="noreferrer">
              {x.label}
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

function matchSummary(m: MatchScore): string {
  return `${m.score}% match: ` + m.criteria.map((c) => `${c.label} ${c.fit == null ? 'unknown' : Math.round(c.fit * 100) + '%'}${c.priority === 'normal' ? '' : ` (${c.priority})`}`).join(', ')
}

export default function HomeCard({ listing: l, reasons, reasonsStatus, match, location, compact, className, style, onOpen, detail, actions }: Props) {
  const [broken, setBroken] = useState<string | null>(null)
  const src = l.image_url ?? l.community?.image_url ?? null
  const showImg = !!src && broken !== src

  const name = l.plan_name ?? l.community?.name ?? 'Home'
  const place = [l.city, [l.state, l.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const noStreet = !l.address || NO_STREET.test(l.address)
  const address = noStreet
    ? [l.lot, l.community?.name].filter(Boolean).join(' · ') || place || 'Address to be announced'
    : `${l.address}${place ? `, ${place}` : ''}`
  const subAddress = noStreet && place && (l.lot || l.community) ? place : null
  const summary = match ? matchSummary(match) : undefined

  const bubbles = [
    l.beds != null && `${fmtNum(l.beds)} bd`,
    l.baths != null && `${fmtNum(l.baths)} ba`,
    l.sqft != null && `${l.sqft.toLocaleString('en-US')} sqft`,
  ].filter((b): b is string => !!b)

  return (
    <article
      className={`home-card panel${compact ? ' compact' : ''}${onOpen ? ' clickable' : ''}${className ? ` ${className}` : ''}`}
      style={style}
    >
      <div className="home-img">
        {showImg ? (
          <img src={src!} alt={`${name}, ${address}`} loading={detail ? 'eager' : 'lazy'} draggable={false} onError={() => setBroken(src)} />
        ) : (
          <div className="home-img-empty" role="img" aria-label="No photo available">
            <HouseIcon />
            <span>Photo not available</span>
          </div>
        )}
      </div>

      <div className="home-body">
        <div className="home-title">
          <h2 className="home-name">
            {onOpen ? (
              <button type="button" className="home-open" onClick={onOpen} aria-label={`View details for ${name}`}>
                {name}
              </button>
            ) : (
              name
            )}
          </h2>
          {match && (
            <span className="match-score" data-tier={match.score >= 85 ? 'high' : match.score >= 70 ? 'mid' : 'low'} title={summary} role="img" aria-label={summary}>
              {match.score}% match
            </span>
          )}
        </div>
        <h3 className="home-address">{address}</h3>
        {subAddress && <p className="home-sub">{subAddress}</p>}
        {location && <LocationChips chips={location} compact={compact} />}

        <div className="tags home-tags">
          {bubbles.map((b) => (
            <span className="tag" key={b}>{b}</span>
          ))}
          <span className="tag stage">{STAGE_LABEL[l.listing_type]}</span>
        </div>

        {l.price != null && (
          <p className="home-price">
            <strong>{fmtMoney(l.price)}</strong>
            {l.was_price != null && l.was_price > l.price && <s>{fmtMoney(l.was_price)}</s>}
          </p>
        )}

        {reasons && reasons.length > 0 && (
          <div className={`ai-band home-why${reasonsStatus === 'loading' ? ' is-loading' : ''}`}>
            <span className="ai-tag">
              {reasonsStatus === 'ai' && (
                <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                  <path d="M8 1.5l1.3 3.6c.15.4.45.7.85.85L13.8 7.3l-3.65 1.35c-.4.15-.7.45-.85.85L8 13.1 6.7 9.5c-.15-.4-.45-.7-.85-.85L2.2 7.3l3.65-1.35c.4-.15.7-.45.85-.85L8 1.5Z" />
                </svg>
              )}
              Why this is a great home for you:
            </span>
            <ul>
              {reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {reasonsStatus === 'loading' && (
              <p className="home-why-status" aria-live="polite">
                Writing your summary…
              </p>
            )}
          </div>
        )}

        {detail && <HomeDetail l={l} />}

        {!detail && (
          <p className="home-builder">
            {l.builder?.name}
            {l.url && (
              <a href={l.url} target="_blank" rel="noreferrer">
                View on builder site
              </a>
            )}
          </p>
        )}

        {actions && <div className="home-actions">{actions}</div>}
      </div>
    </article>
  )
}
