import { useId, useState } from 'react'
import type { InputHTMLAttributes, Ref } from 'react'

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  label: string
  type?: 'text' | 'email' | 'tel' | 'password'
  error?: string
  hint?: string
  ref?: Ref<HTMLInputElement>
}

/** A labelled text input with an inline error and, for passwords, a show/hide toggle. */
export default function Field({ label, type = 'text', error, hint, ref, className, ...rest }: Props) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const [shown, setShown] = useState(false)
  const isPassword = type === 'password'
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  const input = (
    <input
      {...rest}
      ref={ref}
      id={id}
      type={isPassword && shown ? 'text' : type}
      className={`input${className ? ` ${className}` : ''}`}
      aria-invalid={error ? true : rest['aria-invalid']}
      aria-describedby={describedBy}
    />
  )

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {isPassword ? (
        <div className="input-wrap">
          {input}
          <button
            className="reveal"
            type="button"
            aria-controls={id}
            aria-label={shown ? 'Hide password' : 'Show password'}
            onClick={() => setShown((s) => !s)}
          >
            {shown ? 'Hide' : 'Show'}
          </button>
        </div>
      ) : (
        input
      )}
      {hint && !error && (
        <p className="field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  )
}
