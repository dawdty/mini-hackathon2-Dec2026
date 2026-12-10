export type View = 'discover' | 'matched'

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
      </div>
    </header>
  )
}
