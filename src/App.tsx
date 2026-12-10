import { useCallback, useEffect, useState } from 'react'
import NavBar from './components/NavBar'
import type { View } from './components/NavBar'
import Discover from './pages/Discover'
import Matched from './pages/Matched'
import { loadListings } from './data'
import { loadPreferences } from './prefs'
import type { Decision, Listing } from './types'

const viewFromHash = (): View => (location.hash.startsWith('#/matched') ? 'matched' : 'discover')

function loadDecisions(): Record<number, Decision> {
  try {
    return JSON.parse(localStorage.getItem('decisions') ?? '{}') as Record<number, Decision>
  } catch {
    return {}
  }
}

export default function App() {
  const [view, setView] = useState<View>(viewFromHash)
  const [decisions, setDecisions] = useState<Record<number, Decision>>(loadDecisions)
  const [unseen, setUnseen] = useState(0)
  const [prefs] = useState(loadPreferences)
  const [listings, setListings] = useState<Listing[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    loadListings().then(setListings, () => setError(true))
  }, [])

  useEffect(() => {
    const onHash = () => setView(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (view === 'matched') setUnseen(0)
  }, [view])

  const go = (v: View) => {
    location.hash = `#/${v}`
  }

  const decide = useCallback((id: number, d: Decision) => {
    setDecisions((prev) => {
      const next = { ...prev, [id]: d }
      try {
        localStorage.setItem('decisions', JSON.stringify(next))
      } catch {
        // storage unavailable: progress just won't persist
      }
      return next
    })
    if (d === 'accept') setUnseen((n) => n + 1)
  }, [])

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <NavBar view={view} unseenMatches={unseen} />
      <main id="main">
        {error ? (
          <section className="panel deck-empty">
            <div className="panel-body">
              <h1>Couldn't load homes</h1>
              <p className="lead">Reload the page to try again.</p>
            </div>
          </section>
        ) : !listings ? (
          <p className="loading" role="status">Loading homes…</p>
        ) : view === 'matched' ? (
          <Matched listings={listings} prefs={prefs} decisions={decisions} onOpenDiscover={() => go('discover')} />
        ) : (
          <Discover
            listings={listings}
            prefs={prefs}
            decisions={decisions}
            onDecide={decide}
            onOpenMatched={() => go('matched')}
          />
        )}
      </main>
    </>
  )
}
