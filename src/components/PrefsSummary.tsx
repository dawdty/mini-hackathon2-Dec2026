import { describePrefs } from '../options'
import type { StepId } from '../options'
import type { Preferences } from '../types'

interface Props {
  prefs: Preferences
  matchCount: number
  onEdit: (id: StepId) => void
}

/** Every answer with an Edit button, and how many homes they currently match. */
export default function PrefsSummary({ prefs, matchCount, onEdit }: Props) {
  return (
    <div className="summary">
      <dl className="facts editable">
        {describePrefs(prefs).map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>{r.value}</dd>
            <button className="btn ghost" type="button" aria-label={`Edit ${r.label.toLowerCase()}`} onClick={() => onEdit(r.id)}>
              Edit
            </button>
          </div>
        ))}
      </dl>
      {matchCount > 0 ? (
        <p className="match-count" role="status">
          <strong>{matchCount.toLocaleString('en-US')}</strong> {matchCount === 1 ? 'home matches' : 'homes match'}
        </p>
      ) : (
        <p className="match-count warn" role="status">
          No homes match these answers yet. Widen your budget, area or sizes to see more.
        </p>
      )}
    </div>
  )
}
