import { icon } from './icon'

export type View = 'discover' | 'matched'

interface Props {
  view: View
  unseenMatches: number
  /** Shown beside the actions so it is clear whose account this is. */
  userName: string
  onLogout: () => void
}

const TABS: { id: View; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'matched', label: 'Matched' },
]

export default function NavBar({ view, unseenMatches, userName, onLogout }: Props) {
  return (
    <header className="appbar">
      <div className="appbar-row">
        <a className="brand" href="#/discover" aria-label="Anewgo Home Match">
          <img src="/assets/anewgo-logo.png" alt="Anewgo" width={84} height={21} />
          <span>Home Match</span>
        </a>
        <nav className="tabs" aria-label="Main">
          {TABS.map((t) => (
            <a
              key={t.id}
              className="tab"
              href={`#/${t.id}`}
              aria-current={view === t.id ? 'page' : undefined}
            >
              {t.label}
              {t.id === 'matched' && unseenMatches > 0 && (
                <span className="badge" aria-label={`${unseenMatches} new matches`}>
                  {unseenMatches}
                </span>
              )}
            </a>
          ))}
        </nav>
        <div className="appbar-actions">
          <span className="appbar-user" title={userName}>
            {userName}
          </span>
          <a className="btn ghost" href="#/preferences" aria-label="Edit preferences">
            <svg {...icon}>
              <path d="M2.5 4.5h6m3 0h2M2.5 11.5h2m3 0h6" />
              <circle cx="10" cy="4.5" r="1.5" />
              <circle cx="6" cy="11.5" r="1.5" />
            </svg>
            <span>Edit preferences</span>
          </a>
          <button className="btn ghost" type="button" aria-label="Log out" onClick={onLogout}>
            <svg {...icon}>
              <path d="M6.5 2.5h-3v11h3M10 5l3 3-3 3M13 8H6" />
            </svg>
            <span>Log out</span>
          </button>
        </div>
      </div>
    </header>
  )
}
