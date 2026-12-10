import { PRIORITY_LABEL, PRIORITY_OPTIONS, STRICTNESS_OPTIONS, priorityKeys } from '../options'
import type { Preferences, Priority, PriorityKey, Strictness } from '../types'
import SegmentedChoice from './SegmentedChoice'

interface Props {
  prefs: Preferences
  onChange: (p: Pick<Preferences, 'priorities' | 'strictness'>) => void
}

/** How much each answered criterion matters, and how strictly to match. */
export default function PrioritiesStep({ prefs, onChange }: Props) {
  const setPriority = (key: PriorityKey, level: Priority) => {
    const priorities = { ...prefs.priorities }
    if (level === 'normal') delete priorities[key]
    else priorities[key] = level
    onChange({ priorities, strictness: prefs.strictness })
  }

  return (
    <div className="priorities">
      <p className="lead">Mark what you can’t compromise on, and what you’d trade away.</p>
      <div className="priority-list">
        {priorityKeys(prefs).map((key) => (
          <SegmentedChoice<Priority>
            key={key}
            className="priority-row"
            legend={PRIORITY_LABEL[key]}
            options={PRIORITY_OPTIONS}
            value={prefs.priorities[key] ?? 'normal'}
            onChange={(level) => setPriority(key, level)}
          />
        ))}
      </div>
      <SegmentedChoice<Strictness>
        className="priority-strict"
        legend="How strict should matching be?"
        options={STRICTNESS_OPTIONS}
        value={prefs.strictness}
        onChange={(strictness) => onChange({ priorities: prefs.priorities, strictness })}
      />
    </div>
  )
}
