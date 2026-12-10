export type View = 'discover' | 'matched' | 'settings'

interface Props {
  view: View
  unseenMatches: number
}

const TABS: { id: View; label: string }[] = [
  { id: 'discover', label: 'Discover' },
  { id: 'matched', label: 'Matched' },
]

export default function NavBar({ view, unseenMatches }: Props) {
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
        {view !== 'settings' && (
          <a className="btn ghost appbar-settings" href="#/settings" aria-label="Settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
            </svg>
            <span>Settings</span>
          </a>
        )}
      </div>
    </header>
  )
}
