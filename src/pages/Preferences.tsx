import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import ChoiceGroup from '../components/ChoiceGroup'
import CityPicker from '../components/CityPicker'
import PrioritiesStep from '../components/PrioritiesStep'
import PrefsSummary from '../components/PrefsSummary'
import RangeSlider from '../components/RangeSlider'
import WizardNav from '../components/WizardNav'
import { fmtMoney, fmtNum, rankListings } from '../match'
import { BOUNDS, DEFAULT_ACREAGE, STAGE_OPTIONS, cityOptions, fmtAcres, hasYardType, homeTypeOptions } from '../options'
import type { StepId } from '../options'
import { describeNearby, fetchNearby } from '../nearby'
import { DEFAULT_PREFERENCES } from '../prefs'
import type { Listing, Preferences as Prefs, Range } from '../types'

interface Props {
  listings: Listing[]
  /** Saved preferences when editing; null on first run. */
  saved: Prefs | null
  onConfirm: (p: Prefs) => void
}

const NOTES_MAX = 500

const TITLE: Record<StepId, string> = {
  welcome: 'Let’s set up your account',
  budget: 'What’s your budget?',
  location: 'Where are you looking to live?',
  homeType: 'What type of house are you looking for?',
  beds: 'How many bedrooms?',
  baths: 'How many baths?',
  sqft: 'How many square feet?',
  acreage: 'Acreage?',
  stages: 'Which of the following are you looking for?',
  notes: 'Please list any additional needs or wants',
  priorities: 'What matters most?',
  summary: 'Here’s what we got',
}

/** The steps in order; acreage only applies when a chosen home type can have a yard. */
export function activeSteps(draft: Prefs, withWelcome: boolean): StepId[] {
  const steps: StepId[] = ['budget', 'location', 'homeType', 'beds', 'baths', 'sqft']
  if (hasYardType(draft.homeTypes)) steps.push('acreage')
  steps.push('stages', 'notes', 'priorities', 'summary')
  return withWelcome ? ['welcome', ...steps] : steps
}

const rangeOk = (r: Range, allowEqual: boolean) => (allowEqual ? r.min <= r.max : r.min < r.max)

function stepValid(step: StepId, d: Prefs): boolean {
  switch (step) {
    case 'budget': return rangeOk(d.budget, false)
    case 'sqft': return rangeOk(d.sqft, false)
    case 'acreage': return d.acreage != null && rangeOk(d.acreage, false)
    case 'beds': return rangeOk(d.beds, true)
    case 'baths': return rangeOk(d.baths, true)
    case 'location': return d.area != null
    case 'homeType': return d.homeTypes.length > 0
    case 'stages': return d.stages.length > 0
    default: return true
  }
}

export default function Preferences({ listings, saved, onConfirm }: Props) {
  const editing = saved !== null
  const [draft, setDraft] = useState<Prefs>(saved ?? DEFAULT_PREFERENCES)
  const [step, setStep] = useState<StepId>(editing ? 'budget' : 'welcome')
  // Steps the user has passed. After jumping back from the summary, Next goes to the first unanswered step, else the summary.
  const [answered, setAnswered] = useState<Set<StepId>>(() => new Set(saved ? activeSteps(saved, false) : []))
  const [fromSummary, setFromSummary] = useState(false)
  // Reading places out of the notes (/api/nearby) when leaving the notes step.
  const [reading, setReading] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const steps = activeSteps(draft, !editing)
  const questions = steps.filter((s) => s !== 'welcome' && s !== 'summary')
  const index = steps.indexOf(step)
  const valid = stepValid(step, draft)

  const cities = useMemo(() => cityOptions(listings), [listings])
  const homeTypes = useMemo(() => homeTypeOptions(listings), [listings])
  const matchCount = useMemo(() => (step === 'summary' ? rankListings(draft, listings).length : 0), [step, draft, listings])

  useEffect(() => {
    heading.current?.focus()
  }, [step])

  const patch = (p: Partial<Prefs>) => setDraft((d) => ({ ...d, ...p }))

  const setHomeTypes = (types: string[]) => {
    const yard = hasYardType(types)
    setDraft((d) => ({ ...d, homeTypes: types, acreage: yard ? (d.acreage ?? DEFAULT_ACREAGE) : null }))
    if (!yard) {
      setAnswered((a) => {
        const next = new Set(a)
        next.delete('acreage')
        return next
      })
    }
  }

  const readNotes = async (notes: string) => {
    setReading(true)
    setReadError(null)
    try {
      const nearby = await fetchNearby(notes, AbortSignal.timeout(120_000))
      patch({ nearby })
      advance()
    } catch (err) {
      patch({ nearby: null })
      setReadError((err as Error).name === 'TimeoutError' ? 'This is taking too long.' : (err as Error).message)
    } finally {
      setReading(false)
    }
  }

  const next = (e: FormEvent) => {
    e.preventDefault()
    if (!valid || reading) return
    if (step === 'summary') {
      onConfirm({ ...draft, notes: draft.notes.trim() })
      return
    }
    if (step === 'notes') {
      const notes = draft.notes.trim()
      if (!notes) patch({ nearby: null })
      else if (!readError && draft.nearby?.notes !== notes) {
        void readNotes(notes)
        return
      }
    }
    advance()
  }

  const advance = () => {
    const done = new Set(answered).add(step)
    setAnswered(done)
    if (fromSummary) {
      const pending = steps.find((s) => s !== 'welcome' && s !== 'summary' && !done.has(s))
      if (!pending) setFromSummary(false)
      setStep(pending ?? 'summary')
    } else {
      setStep(steps[index + 1])
    }
  }

  const prev = () => setStep(steps[index - 1])

  const edit = (id: StepId) => {
    setFromSummary(true)
    setStep(id)
  }

  const isQuestion = step !== 'welcome' && step !== 'summary'

  return (
    <section className="panel wizard" aria-label="Preferences">
      <form className="panel-body" onSubmit={next} noValidate>
        <div className="wizard-top">
          {isQuestion ? (
            <p className="wizard-step">
              Question {questions.indexOf(step) + 1} of {questions.length}
            </p>
          ) : (
            <span />
          )}
          {editing && (
            <a className="wizard-cancel" href="#/discover">
              Cancel
            </a>
          )}
        </div>
        {isQuestion && (
          <div className="wizard-progress" aria-hidden="true">
            <span style={{ width: `${((questions.indexOf(step) + 1) / questions.length) * 100}%` }} />
          </div>
        )}

        <h1 ref={heading} tabIndex={-1} id="step-title">
          {TITLE[step]}
        </h1>

        <div className="wizard-body">
          {step === 'welcome' && <p className="lead">A few quick questions, and we’ll line up homes that fit you.</p>}

          {step === 'budget' && (
            <RangeSlider
              label="Budget"
              value={draft.budget}
              {...BOUNDS.price}
              format={fmtMoney}
              onChange={(budget) => patch({ budget })}
            />
          )}

          {step === 'location' && <CityPicker options={cities} value={draft.area} onChange={(area) => patch({ area })} />}

          {step === 'homeType' && (
            <>
              <p className="lead">Select all that apply.</p>
              <ChoiceGroup
                legend={TITLE.homeType}
                options={homeTypes.map((o) => ({ value: o.value, label: o.label, hint: `${o.count} ${o.count === 1 ? 'home' : 'homes'}` }))}
                selected={draft.homeTypes}
                onChange={setHomeTypes}
              />
            </>
          )}

          {step === 'beds' && (
            <RangeSlider label="Bedrooms" value={draft.beds} {...BOUNDS.beds} allowEqual format={fmtNum} onChange={(beds) => patch({ beds })} />
          )}

          {step === 'baths' && (
            <RangeSlider label="Baths" value={draft.baths} {...BOUNDS.baths} allowEqual format={fmtNum} onChange={(baths) => patch({ baths })} />
          )}

          {step === 'sqft' && (
            <RangeSlider
              label="Square feet"
              value={draft.sqft}
              {...BOUNDS.sqft}
              format={(n) => n.toLocaleString('en-US')}
              onChange={(sqft) => patch({ sqft })}
            />
          )}

          {step === 'acreage' && draft.acreage && (
            <RangeSlider label="Acreage" value={draft.acreage} {...BOUNDS.acreage} format={fmtAcres} onChange={(acreage) => patch({ acreage })} />
          )}

          {step === 'stages' && (
            <>
              <p className="lead">Select all that apply.</p>
              <ChoiceGroup
                legend={TITLE.stages}
                options={STAGE_OPTIONS}
                selected={draft.stages}
                onChange={(stages) => patch({ stages })}
              />
            </>
          )}

          {step === 'notes' && (
            <div className="field">
              <textarea
                className="input textarea"
                rows={6}
                maxLength={NOTES_MAX}
                value={draft.notes}
                aria-labelledby="step-title"
                aria-describedby="notes-count"
                placeholder="Optional. A first-floor primary suite, a big yard, near the airport, a Trader Joe’s close by…"
                onChange={(e) => {
                  setReadError(null)
                  patch({ notes: e.target.value })
                }}
              />
              <p className="field-hint counter" id="notes-count">
                {draft.notes.length} / {NOTES_MAX}
              </p>
              <p className="field-hint">Mention places too, like “within 20 minutes of RTP” or “Trader Joe’s nearby”, and we’ll check the distance from every home.</p>
              {readError && (
                <p className="field-error" role="alert">
                  Couldn’t read places from your notes: {readError} Press Next to continue without them, or edit and try again.
                </p>
              )}
              {draft.nearby && draft.nearby.notes === draft.notes.trim() && draft.nearby.anchors.length + draft.nearby.wishes.length > 0 && (
                <div className="ai-band nearby-read">
                  <span className="ai-tag">We’ll check distances to:</span>
                  <span className="ai-text">{describeNearby(draft.nearby)}</span>
                </div>
              )}
            </div>
          )}

          {step === 'priorities' && <PrioritiesStep prefs={draft} onChange={patch} />}

          {step === 'summary' && <PrefsSummary prefs={draft} matchCount={matchCount} onEdit={edit} />}
        </div>

        <WizardNav
          onPrev={index > 0 ? prev : undefined}
          nextLabel={reading ? 'Reading your notes…' : step === 'summary' ? 'See my homes' : 'Next'}
          nextDisabled={!valid || reading}
        />
      </form>
    </section>
  )
}
