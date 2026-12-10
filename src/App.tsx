import { useCallback, useEffect, useState } from 'react'
import NavBar from './components/NavBar'
import type { View } from './components/NavBar'
import Discover from './pages/Discover'
import Login from './pages/Login'
import Matched from './pages/Matched'
import Preferences from './pages/Preferences'
import Settings from './pages/Settings'
import SignUp from './pages/SignUp'
import { currentAccount, endSession, hasAccounts, startSession } from './auth'
import { loadListings } from './data'
import { loadDecisions, loadPreferences, loadUnseen, saveDecisions, savePreferences, saveUnseen } from './prefs'
import { resolveRoute, routeHash } from './routes'
import type { Route } from './routes'
import type { Account, Decision, Listing, Preferences as Prefs } from './types'

interface Session {
  account: Account
  prefs: Prefs | null
  decisions: Record<number, Decision>
  unseen: number
}

const loadSession = (account: Account | null): Session | null =>
  account && {
    account,
    prefs: loadPreferences(account.username),
    decisions: loadDecisions(account.username),
    unseen: loadUnseen(account.username),
  }

const go = (r: Route) => {
  location.hash = routeHash(r)
}

export default function App() {
  const [hash, setHash] = useState(location.hash)
  const [session, setSession] = useState<Session | null>(() => loadSession(currentAccount()))
  const [listings, setListings] = useState<Listing[] | null>(null)
  const [error, setError] = useState(false)

  const route = resolveRoute(hash, {
    loggedIn: session !== null,
    hasPrefs: session?.prefs != null,
    hasAccounts: hasAccounts(),
  })
  const needsListings = route === 'preferences' || route === 'discover' || route === 'matched' || route === 'settings'

  useEffect(() => {
    if (needsListings && !listings) loadListings().then(setListings, () => setError(true))
  }, [needsListings, listings])

  useEffect(() => {
    const onHash = () => setHash(location.hash)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // Keep the address bar honest: a redirected route replaces the entry instead of piling up history.
  useEffect(() => {
    if (location.hash !== routeHash(route)) location.replace(routeHash(route))
  }, [route, hash])

  // Opening the Matched tab clears the new-match badge.
  const seeingMatches = route === 'matched' && session !== null
  const username = session?.account.username
  useEffect(() => {
    if (!seeingMatches || !username) return
    setSession((s) => (s && s.unseen !== 0 ? { ...s, unseen: 0 } : s))
    saveUnseen(username, 0)
  }, [seeingMatches, username])

  const signIn = useCallback((account: Account) => {
    startSession(account.username)
    const next = loadSession(account)
    setSession(next)
    go(next?.prefs ? 'discover' : 'preferences')
  }, [])

  const logOut = useCallback(() => {
    endSession()
    setSession(null)
    go('login')
  }, [])

  const confirmPrefs = useCallback(
    (p: Prefs) => {
      if (!session) return
      savePreferences(session.account.username, p)
      setSession({ ...session, prefs: p })
      go('discover')
    },
    [session],
  )

  const decide = useCallback(
    (id: number, d: Decision) => {
      if (!username) return
      setSession((s) => {
        if (!s) return s
        const decisions = { ...s.decisions, [id]: d }
        const unseen = d === 'accept' ? s.unseen + 1 : s.unseen
        saveDecisions(username, decisions)
        saveUnseen(username, unseen)
        return { ...s, decisions, unseen }
      })
    },
    [username],
  )

  const removeDecision = useCallback(
    (id: number) => {
      if (!username) return
      setSession((s) => {
        if (!s || s.decisions[id] !== 'accept') return s
        const decisions = { ...s.decisions }
        delete decisions[id]
        const unseen = Math.max(0, s.unseen - 1)
        saveDecisions(username, decisions)
        if (unseen !== s.unseen) saveUnseen(username, unseen)
        return { ...s, decisions, unseen }
      })
    },
    [username],
  )

  const showNav = session !== null && (route === 'discover' || route === 'matched' || route === 'settings')

  const body = () => {
    if (route === 'signup') return <SignUp onDone={signIn} />
    if (route === 'login') return <Login onDone={signIn} />
    if (error) {
      return (
        <section className="panel deck-empty">
          <div className="panel-body">
            <h1>Couldn't load homes</h1>
            <p className="lead">Reload the page to try again.</p>
          </div>
        </section>
      )
    }
    if (!listings || !session) {
      return (
        <p className="loading" role="status">
          Loading homes…
        </p>
      )
    }
    if (route === 'preferences') {
      // Keyed by account so one user's draft never leaks into another's wizard.
      return <Preferences key={session.account.username} listings={listings} saved={session.prefs} onConfirm={confirmPrefs} />
    }
    if (!session.prefs) return null
    if (route === 'settings') {
      return (
        <Settings
          account={session.account}
          listings={listings}
          prefs={session.prefs}
          onEditPreferences={() => go('preferences')}
          onOpenDiscover={() => go('discover')}
        />
      )
    }
    return route === 'matched' ? (
      <Matched listings={listings} prefs={session.prefs} decisions={session.decisions} onOpenDiscover={() => go('discover')} onRemoveMatch={removeDecision} />
    ) : (
      <Discover
        listings={listings}
        prefs={session.prefs}
        decisions={session.decisions}
        onDecide={decide}
        onOpenMatched={() => go('matched')}
      />
    )
  }

  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      {showNav && session && (
        <NavBar
          view={route as View}
          unseenMatches={session.unseen}
          userName={session.account.name.split(/\s+/)[0] || session.account.username}
          onLogout={logOut}
        />
      )}
      <main id="main">{body()}</main>
    </>
  )
}
