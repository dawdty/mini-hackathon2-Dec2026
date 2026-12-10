import { useEffect, useMemo, useRef, useState } from 'react'
import HomeCard from '../components/HomeCard'
import { explainMatch, matchScore, rankListings } from '../match'
import { locationChips } from '../nearby'
import type { Decision, Listing, Preferences } from '../types'

interface Props {
  listings: Listing[]
  prefs: Preferences
  decisions: Record<number, Decision>
  onOpenDiscover: () => void
  onRemoveMatch: (id: number) => void
}

export default function Matched({ listings, prefs, decisions, onOpenDiscover, onRemoveMatch }: Props) {
  const accepted = useMemo(
    () =>
      rankListings(prefs, listings)
        .filter((l) => decisions[l.id] === 'accept')
        .map((l) => ({ l, m: matchScore(prefs, l), loc: locationChips(prefs, l) })),
    [prefs, listings, decisions],
  )

  const [openId, setOpenId] = useState<number | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const selected = useMemo(() => accepted.find(({ l }) => l.id === openId) ?? null, [accepted, openId])
  const hasSelected = selected !== null

  const removeMatch = (l: Listing) => {
    if (openId === l.id) setOpenId(null)
    onRemoveMatch(l.id)
  }

  const removeButton = (l: Listing) => {
    const name = l.plan_name ?? l.community?.name ?? 'Home'
    return (
      <button type="button" className="btn ghost remove-match" aria-label={`Remove ${name} from matched homes`} onClick={() => removeMatch(l)}>
        Remove match
      </button>
    )
  }

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (hasSelected && !d.open) d.showModal()
    else if (!hasSelected && d.open) d.close()
  }, [hasSelected])

  const closeDialog = () => {
    setOpenId(null)
    const opener = openerRef.current
    openerRef.current = null
    if (opener?.isConnected) opener.focus()
  }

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
        {accepted.map(({ l, m, loc }) => (
          <HomeCard
            key={l.id}
            listing={l}
            match={m}
            location={loc}
            compact
            onOpen={() => {
              openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
              setOpenId(l.id)
            }}
            actions={removeButton(l)}
          />
        ))}
      </div>
      <dialog
        ref={dialogRef}
        className="home-dialog"
        aria-label={selected ? `${selected.l.plan_name ?? selected.l.community?.name ?? 'Home'} details` : undefined}
        onCancel={(e) => {
          e.preventDefault()
          closeDialog()
        }}
        onClose={closeDialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeDialog()
        }}
      >
        {selected && (
          <>
            <button type="button" className="btn ghost home-dialog-close" aria-label="Close" onClick={closeDialog}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
            <HomeCard listing={selected.l} match={selected.m} location={selected.loc} reasons={explainMatch(prefs, selected.l)} detail actions={removeButton(selected.l)} />
          </>
        )}
      </dialog>
    </section>
  )
}
