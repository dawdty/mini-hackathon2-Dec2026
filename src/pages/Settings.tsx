import { useMemo } from 'react'
import { describePrefs } from '../options'
import { rankListings } from '../match'
import type { Account, Listing, Preferences } from '../types'

interface Props {
  account: Account
  listings: Listing[]
  prefs: Preferences
  onEditPreferences: () => void
  onOpenDiscover: () => void
}

function formatPhone(digits: string): string {
  if (digits.length !== 10) return digits
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
}

export default function Settings({ account, listings, prefs, onEditPreferences, onOpenDiscover }: Props) {
  const matchCount = useMemo(() => rankListings(prefs, listings).length, [prefs, listings])
  const rows = useMemo(() => describePrefs(prefs), [prefs])

  return (
    <div className="settings">
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="lead">Your account details and the home preferences used to rank matches.</p>
      </div>

      <section className="panel" aria-labelledby="profile-h">
        <div className="panel-head">
          <h2 id="profile-h">Profile</h2>
        </div>
        <div className="panel-body settings-fields">
          <p className="settings-note">Signed-in account details for this browser.</p>
          <dl className="facts">
            <div>
              <dt>Name</dt>
              <dd>{account.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{account.email}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{formatPhone(account.phone)}</dd>
            </div>
            <div>
              <dt>Username</dt>
              <dd>{account.username}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="panel" aria-labelledby="prefs-h">
        <div className="panel-head">
          <h2 id="prefs-h">Home preferences</h2>
        </div>
        <div className="panel-body settings-fields">
          <dl className="facts">
            {rows.map((r) => (
              <div key={r.id}>
                <dt>{r.label}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="panel-foot settings-foot">
          <p className="settings-count">
            {matchCount.toLocaleString('en-US')} {matchCount === 1 ? 'home matches' : 'homes match'} these preferences
          </p>
          <div className="settings-actions">
            <button type="button" className="btn" onClick={onOpenDiscover}>
              Back to Discover
            </button>
            <button type="button" className="btn primary" onClick={onEditPreferences}>
              Change preferences
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
