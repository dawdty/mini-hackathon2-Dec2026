import { icon } from './icon'

interface Props {
  /** Omit on the first screen: only the Next arrow shows, bottom right. */
  onPrev?: () => void
  nextLabel?: string
  nextDisabled?: boolean
}

/** Previous (bottom left) and Next (bottom right). Next submits the surrounding form. */
export default function WizardNav({ onPrev, nextLabel = 'Next', nextDisabled = false }: Props) {
  return (
    <div className="wizard-nav">
      {onPrev && (
        <button className="btn" type="button" onClick={onPrev}>
          <svg {...icon}>
            <path d="M13 8H3m4-4L3 8l4 4" />
          </svg>
          Previous
        </button>
      )}
      <button className="btn primary next" type="submit" disabled={nextDisabled}>
        {nextLabel}
        <svg {...icon}>
          <path d="M3 8h10M9 4l4 4-4 4" />
        </svg>
      </button>
    </div>
  )
}
