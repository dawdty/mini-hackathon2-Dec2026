import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Field from '../components/Field'
import { verifyLogin } from '../auth'
import type { Account } from '../types'

interface Props {
  onDone: (account: Account) => void
}

export default function Login({ onDone }: Props) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const userRef = useRef<HTMLInputElement>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      const account = await verifyLogin(username, password)
      if (account) {
        onDone(account)
        return
      }
      setFailed(true)
      userRef.current?.focus()
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel auth-card" aria-labelledby="auth-title">
      <div className="panel-body">
        <img className="auth-logo" src="/assets/anewgo-logo.png" alt="Anewgo" width={105} height={26} />
        <h1 id="auth-title">Log in</h1>
        <p className="lead">Welcome back. Pick up where you left off.</p>

        {failed && (
          <div className="error-summary" role="alert">
            Username or password is incorrect.
          </div>
        )}

        <form className="form" onSubmit={submit} noValidate>
          <Field
            ref={userRef}
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={failed || undefined}
          />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            aria-invalid={failed || undefined}
          />
          <button className="btn primary submit" type="submit" disabled={busy || !username || !password}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
      </div>
      <div className="panel-foot">
        New here? <a href="#/signup">Create an account</a>
      </div>
    </section>
  )
}
