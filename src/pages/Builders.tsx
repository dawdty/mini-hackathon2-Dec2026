import { useEffect, useMemo, useState } from 'react'
import { accountUsernames } from '../auth'
import { builderStats, loadAccepts } from '../builders'
import type { BuilderHome } from '../builders'
import { STAGE_LABEL, fmtMoney, fmtNum } from '../match'
import type { Listing } from '../types'

const NO_STREET = /no street address/i

/** Same name and address fallbacks as HomeCard. */
function describe(l: Listing): { name: string; address: string } {
  const place = [l.city, [l.state, l.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const noStreet = !l.address || NO_STREET.test(l.address)
  return {
    name: l.plan_name ?? l.community?.name ?? 'Home',
    address: noStreet
      ? [l.lot, l.community?.name].filter(Boolean).join(' · ') || place || 'Address to be announced'
      : `${l.address}${place ? `, ${place}` : ''}`,
  }
}

function HomeRow({ listing: l, matches }: BuilderHome) {
  const { name, address } = describe(l)
  const facts = [
    l.beds != null && `${fmtNum(l.beds)} bd`,
    l.baths != null && `${fmtNum(l.baths)} ba`,
    l.sqft != null && `${l.sqft.toLocaleString('en-US')} sqft`,
  ].filter((f): f is string => !!f)

  return (
    <li className="bh-row">
      <div className="bh-main">
        <strong>{name}</strong>
        <span>{address}</span>
      </div>
      <div className="bh-meta">
        <span className="tag">{STAGE_LABEL[l.listing_type]}</span>
        {l.price != null && <span className="bh-price">{fmtMoney(l.price)}</span>}
        {facts.length > 0 && <span className="bh-facts">{facts.join(' · ')}</span>}
      </div>
      <span className="bh-count">
        {matches > 0 ? <span className="badge">{matches}</span> : <span className="bh-zero">0</span>}
        <span className="sr"> accepted</span>
      </span>
      {l.url && (
        <a className="bh-link" href={l.url} target="_blank" rel="noreferrer">
          View on builder site
        </a>
      )}
    </li>
  )
}

export default function Builders({ listings }: { listings: Listing[] }) {
  const [accepts, setAccepts] = useState(() => loadAccepts(accountUsernames()))
  const [onlyMatched, setOnlyMatched] = useState(false)

  // Another tab accepting a home (or an account being created) fires `storage` here.
  useEffect(() => {
    const refresh = () => setAccepts(loadAccepts(accountUsernames()))
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])

  const { groups, peopleMatched, homesMatched } = useMemo(() => builderStats(listings, accepts), [listings, accepts])

  return (
    <div className="builders">
      <div className="builders-top">
        <a className="brand" href="#/discover" aria-label="Anewgo Home Match">
          <img src="/assets/anewgo-logo.png" alt="Anewgo" width={84} height={21} />
        </a>
        <a href="#/discover">Back to app</a>
      </div>

      <h1 className="page-title">Builders</h1>
      <p className="lead">
        {groups.length} {groups.length === 1 ? 'builder' : 'builders'} · {listings.length} {listings.length === 1 ? 'home' : 'homes'} ·{' '}
        {peopleMatched} {peopleMatched === 1 ? 'person has' : 'people have'} matched with {homesMatched} {homesMatched === 1 ? 'home' : 'homes'}
      </p>

      {homesMatched === 0 && (
        <div className="panel deck-empty builders-empty" role="status">
          <div className="panel-body">No one has matched a home yet.</div>
        </div>
      )}

      <label className="builders-filter">
        <input type="checkbox" checked={onlyMatched} onChange={(e) => setOnlyMatched(e.target.checked)} />
        Only show homes with matches
      </label>

      <div className="stack">
        {groups.map((g) => {
          const homes = onlyMatched ? g.homes.filter((h) => h.matches > 0) : g.homes
          return (
            <details className="panel builder" key={g.id ?? 'unknown'} open={g.homesWithMatches > 0}>
              <summary className="panel-head builder-head">
                <strong className="builder-name">{g.name}</strong>
                <span>{g.homes.length} {g.homes.length === 1 ? 'home' : 'homes'}</span>
                <span>{g.peopleMatched} {g.peopleMatched === 1 ? 'person' : 'people'} matched</span>
                <span>{g.homesWithMatches} {g.homesWithMatches === 1 ? 'home' : 'homes'} with matches</span>
              </summary>
              {homes.length > 0 && (
                <ul className="builder-homes">
                  {homes.map((h) => (
                    <HomeRow key={h.listing.id} {...h} />
                  ))}
                </ul>
              )}
            </details>
          )
        })}
      </div>
    </div>
  )
}
