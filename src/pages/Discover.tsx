import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import HomeCard from '../components/HomeCard'
import { matchScore, rankListings } from '../match'
import { locationChips } from '../nearby'
import { prefetchWhy, useWhy } from '../why'
import type { Decision, Listing, Preferences } from '../types'

interface Props {
  listings: Listing[]
  prefs: Preferences
  decisions: Record<number, Decision>
  onDecide: (id: number, d: Decision) => void
  onOpenMatched: () => void
}

const ANIM_MS = 350
const VISIBLE = 3

const icon = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, viewBox: '0 0 16 16' } as const

export default function Discover({ listings, prefs, decisions, onDecide, onOpenMatched }: Props) {
  const ranked = useMemo(() => rankListings(prefs, listings), [prefs, listings])
  const remaining = useMemo(() => ranked.filter((l) => !decisions[l.id]), [ranked, decisions])
  // Scored and located once per visible card, not on every render of the swipe animation.
  const stack = useMemo(
    () => remaining.slice(0, VISIBLE).map((l) => ({ l, m: matchScore(prefs, l), loc: locationChips(prefs, l) })),
    [prefs, remaining],
  )
  const [leaving, setLeaving] = useState<Decision | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const top = remaining[0]
  const { reasons, status } = useWhy(prefs, top)

  // Warm the next card only: at most one extra request, so the next swipe shows the AI text instantly.
  const next = remaining[1]
  useEffect(() => {
    if (next) prefetchWhy(prefs, next)
  }, [prefs, next])

  const decide = useCallback(
    (d: Decision) => {
      if (!top || leaving) return
      setLeaving(d)
      // Timeout, not transitionend: prefers-reduced-motion removes the transition but must still advance.
      timer.current = window.setTimeout(() => {
        onDecide(top.id, d)
        setLeaving(null)
      }, ANIM_MS)
    },
    [top, leaving, onDecide],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (e.key === 'ArrowLeft') decide('reject')
      else if (e.key === 'ArrowRight') decide('accept')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [decide])

  if (!top) {
    return (
      <section className="panel deck-empty">
        <div className="panel-body">
          <h1>You've seen every match</h1>
          <p className="lead">
            {ranked.length === 0
              ? 'No homes fit your preferences yet. Widen your budget or search area to see more.'
              : 'There are no more homes that fit your preferences right now. Check back soon, or review the ones you accepted.'}
          </p>
          <button className="btn primary" type="button" onClick={onOpenMatched}>
            Go to Matched
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="discover" aria-label="Discover homes">
      <p className="deck-count" aria-live="polite">
        {remaining.length} {remaining.length === 1 ? 'home' : 'homes'} to review
      </p>
      <div className="deck">
        {/* Reversed so the top card paints last; keys keep each card's node stable as the stack advances. */}
        {[...stack].reverse().map(({ l, m, loc }) => {
          const i = stack.findIndex((s) => s.l === l)
          const isTop = i === 0
          const cls = isTop && leaving ? `leaving-${leaving}` : ''
          // While the top card leaves, the cards behind step forward one place.
          const depth = leaving ? Math.max(0, i - 1) : i
          return (
            <HomeCard
              key={l.id}
              listing={l}
              match={m}
              location={loc}
              reasons={isTop ? reasons : undefined}
              reasonsStatus={isTop ? status : undefined}
              className={`deck-card ${cls}`}
              style={{ '--depth': depth, zIndex: VISIBLE - i } as CSSProperties}
            />
          )
        })}
      </div>
      <div className="deck-actions">
        <button className="btn" type="button" onClick={() => decide('reject')} disabled={!!leaving} aria-keyshortcuts="ArrowLeft">
          <svg {...icon}><path d="m4 4 8 8M12 4l-8 8" /></svg>
          Reject
        </button>
        <button className="btn primary" type="button" onClick={() => decide('accept')} disabled={!!leaving} aria-keyshortcuts="ArrowRight">
          <svg {...icon}><path d="m3 8.5 3.5 3.5L13 4.5" /></svg>
          Accept
        </button>
      </div>
      <p className="deck-hint">Tip: use the ← and → keys.</p>
    </section>
  )
}
