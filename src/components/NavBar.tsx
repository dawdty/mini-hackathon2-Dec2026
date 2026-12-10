import { icon } from './icon'

export type View = 'discover' | 'matched' | 'settings'

interface Props {
  view: View
  unseenMatches: number
  /** Shown beside the actions so it is clear whose account this is. */
  userName: string
  onLogout: () => void
}

const TABS: { id: Exclude<View, 'settings'>; label: string }[] = [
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
          {view !== 'settings' && (
            <a className="btn ghost appbar-settings" href="#/settings" aria-label="Settings">
              <svg {...icon}>
                <circle cx="8" cy="8" r="2.2" />
                <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
              </svg>
              <span>Settings</span>
            </a>
          )}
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
