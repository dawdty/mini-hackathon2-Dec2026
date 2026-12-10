import { useState } from 'react'
import type { CSSProperties } from 'react'
import type { Listing } from '../types'
import { STAGE_LABEL, fmtMoney, fmtNum } from '../match'
import type { MatchScore } from '../match'

interface Props {
  listing: Listing
  /** "Why this is a great home for you" bullets; omit to hide the block. */
  reasons?: string[]
  /** 'ai' shows the sparkle; 'loading' dims the rule-based bullets while the summary is written. */
  reasonsStatus?: 'loading' | 'ai' | 'fallback'
  /** 0–100 preference match shown right of the name. */
  match?: MatchScore
  compact?: boolean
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

function matchSummary(m: MatchScore): string {
  return `${m.score}% match: ` + m.criteria.map((c) => `${c.label} ${c.fit == null ? 'unknown' : Math.round(c.fit * 100) + '%'}${c.priority === 'normal' ? '' : ` (${c.priority})`}`).join(', ')
}

export default function HomeCard({ listing: l, reasons, reasonsStatus, match, compact, className, style }: Props) {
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
    <article className={`home-card panel${compact ? ' compact' : ''}${className ? ` ${className}` : ''}`} style={style}>
      <div className="home-img">
        {showImg ? (
          <img src={src!} alt={`${name}, ${address}`} loading="lazy" draggable={false} onError={() => setBroken(src)} />
        ) : (
          <div className="home-img-empty" role="img" aria-label="No photo available">
            <HouseIcon />
            <span>Photo not available</span>
          </div>
        )}
      </div>

      <div className="home-body">
        <div className="home-title">
          <h2 className="home-name">{name}</h2>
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

        <p className="home-builder">
          {l.builder?.name}
          {l.url && (
            <a href={l.url} target="_blank" rel="noreferrer">
              View on builder site
            </a>
          )}
        </p>
      </div>
    </article>
  )
}
