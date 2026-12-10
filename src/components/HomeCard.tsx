import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { BuilderReviews, Listing } from '../types'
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
  compact?: boolean
  /** Makes the whole card open details (grid cards). */
  onOpen?: () => void
  /** Show the full listing details (modal). */
  detail?: boolean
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

/** "Ashton Woods Homes and Starlight Homes" -> "Ashton Woods"; keeps the line short on cards. */
const shortBuilder = (name: string) => name.split(/,| and | Homes| Corporation| Inc\b| of /)[0].trim() || name

/** Google rating + reliability next to the builder's name. */
function BuilderRating({ r }: { r: BuilderReviews }) {
  const rel = r.reliability
  const title = `${r.rating.toFixed(1)} stars from ${r.ratings.toLocaleString('en-US')} Google ratings` + (rel ? `; reliability ${rel.score}/100 (${rel.confidence.toLowerCase()} confidence)` : '')
  return (
    <span className="builder-rating" title={title}>
      <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M8 1.6l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.4l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.6Z" />
      </svg>
      {r.rating.toFixed(1)}
      <span className="builder-rating-n">({r.ratings.toLocaleString('en-US')})</span>
      {rel && <span className="tag" data-rel={rel.label.toLowerCase()}>{rel.label} builder</span>}
    </span>
  )
}

/** What buyers say about the builder: AI summary of Google reviews, praise, complaints, and caveats. */
function BuilderReviewsBlock({ r }: { r: BuilderReviews }) {
  const issues = r.common_issues.filter((i) => i.mentions > 1).slice(0, 3)
  return (
    <details className="home-reviews">
      <summary>What buyers say about {shortBuilder(r.name)}</summary>
      {r.summary && <p>{r.summary}</p>}
      {r.pros.length > 0 && (
        <>
          <h4>Praised for</h4>
          <ul>{r.pros.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul>
        </>
      )}
      {r.cons.length > 0 && (
        <>
          <h4>Common complaints</h4>
          <ul>{r.cons.slice(0, 3).map((x) => <li key={x}>{x}</li>)}</ul>
        </>
      )}
      {issues.length > 0 && <p className="home-reviews-issues">Most mentioned problems: {issues.map((i) => `${i.issue.toLowerCase()} (${i.mentions})`).join('; ')}</p>}
      <p className="home-reviews-src">
        AI summary of {r.ratings.toLocaleString('en-US')} Google ratings and the reviews behind them
        {r.reliability && `. Reliability ${r.reliability.score}/100, ${r.reliability.confidence.toLowerCase()} confidence`}.
        {r.caveats[0] && ` Note: ${r.caveats[0]}`}
      </p>
    </details>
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

export default function HomeCard({ listing: l, reasons, reasonsStatus, match, compact, className, style, onOpen, detail }: Props) {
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
            <span className="home-builder-name">
              {l.builder?.name}
              {l.builder?.reviews && <BuilderRating r={l.builder.reviews} />}
            </span>
            {l.url && (
              <a href={l.url} target="_blank" rel="noreferrer">
                View on builder site
              </a>
            )}
          </p>
        )}
        {l.builder?.reviews?.summary && <BuilderReviewsBlock r={l.builder.reviews} />}
      </div>
    </article>
  )
}
