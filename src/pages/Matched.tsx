import { useMemo } from 'react'
import HomeCard from '../components/HomeCard'
import { matchScore, rankListings } from '../match'
import type { Decision, Listing, Preferences } from '../types'

interface Props {
  listings: Listing[]
  prefs: Preferences
  decisions: Record<number, Decision>
  onOpenDiscover: () => void
}

export default function Matched({ listings, prefs, decisions, onOpenDiscover }: Props) {
  const accepted = useMemo(
    () =>
      rankListings(prefs, listings)
        .filter((l) => decisions[l.id] === 'accept')
        .map((l) => ({ l, m: matchScore(prefs, l) })),
    [prefs, listings, decisions],
  )

  if (accepted.length === 0) {
    return (
      <section className="panel deck-empty">
        <div className="panel-body">
          <h1>No matches yet</h1>
          <p className="lead">Accept a home on Discover and it will show up here.</p>
          <button className="btn primary" type="button" onClick={onOpenDiscover}>
            Back to Discover
          </button>
        </div>
      </section>
    )
  }

  return (
    <section aria-label="Matched homes">
      <h1 className="page-title">Matched</h1>
      <p className="lead">
        {accepted.length} {accepted.length === 1 ? 'home' : 'homes'} you accepted.
      </p>
      <div className="match-grid">
        {accepted.map(({ l, m }) => (
          <HomeCard key={l.id} listing={l} match={m} compact />
        ))}
      </div>
    </section>
  )
}
