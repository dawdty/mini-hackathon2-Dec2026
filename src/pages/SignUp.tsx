import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Field from '../components/Field'
import { SIGNUP_FIELDS, createAccount, validateSignUp } from '../auth'
import type { SignUpField, SignUpInput } from '../auth'
import type { Account } from '../types'

interface Props {
  onDone: (account: Account) => void
}

type Errors = Partial<Record<SignUpField, string>>

const EMPTY: SignUpInput = { name: '', email: '', phone: '', username: '', password: '' }

const LABEL: Record<SignUpField, string> = { name: 'Name', email: 'Email', phone: 'Phone number', username: 'Username', password: 'Password' }

export default function SignUp({ onDone }: Props) {
  const [values, setValues] = useState<SignUpInput>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const refs = useRef<Partial<Record<SignUpField, HTMLInputElement | null>>>({})

  const set = (f: SignUpField) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [f]: e.target.value }))
    // A taken-username error is about the stored accounts, not the text, so it clears once the text changes.
    if (f === 'username') setErrors((er) => ({ ...er, username: undefined }))
  }

  const blur = (f: SignUpField) => () => {
    if (values[f] === '' && !errors[f]) return
    setErrors((er) => ({ ...er, [f]: validateSignUp(values)[f] }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    const found = validateSignUp(values)
    setErrors(found)
    const first = SIGNUP_FIELDS.find((f) => found[f])
    if (first) {
      refs.current[first]?.focus()
      return
    }
    setBusy(true)
    try {
      const res = await createAccount(values)
      if (res.ok) {
        onDone(res.account)
        return
      }
      setErrors({ username: 'That username is taken. Try another.' })
      refs.current.username?.focus()
    } finally {
      setBusy(false)
    }
  }

  const shown = SIGNUP_FIELDS.filter((f) => errors[f])
  const props = (f: SignUpField) => ({
    label: LABEL[f],
    value: values[f],
    error: errors[f],
    onChange: set(f),
    onBlur: blur(f),
    ref: (el: HTMLInputElement | null) => {
      refs.current[f] = el
    },
  })

  return (
    <section className="panel auth-card" aria-labelledby="auth-title">
      <div className="panel-body">
        <img className="auth-logo" src="/assets/anewgo-logo.png" alt="Anewgo" width={105} height={26} />
        <h1 id="auth-title">Create your account</h1>
        <p className="lead">Tell us who you are, then we’ll ask what you want in a home.</p>

        {shown.length > 0 && (
          <div className="error-summary" role="alert">
            <strong>Please fix {shown.length === 1 ? '1 field' : `${shown.length} fields`}:</strong>
            <ul>
              {shown.map((f) => (
                <li key={f}>
                  {LABEL[f]}: {errors[f]}
                </li>
              ))}
            </ul>
          </div>
        )}

        <form className="form" onSubmit={submit} noValidate>
          <Field {...props('name')} autoComplete="name" />
          <Field {...props('email')} type="email" autoComplete="email" inputMode="email" />
          <Field {...props('phone')} type="tel" autoComplete="tel" inputMode="tel" hint="10 digits, like 919 555 0123" />
          <Field {...props('username')} autoComplete="username" autoCapitalize="none" spellCheck={false} />
          <Field {...props('password')} type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number" />
          <button className="btn primary submit" type="submit" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      </div>
      <div className="panel-foot">
        Already have an account? <a href="#/login">Log in</a>
      </div>
    </section>
  )
}
