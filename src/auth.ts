import { readJSON, removeKey, writeJSON } from './storage'
import type { Account } from './types'

/*
 * Demo-grade accounts: there is no backend, so accounts and the session live in this browser's
 * localStorage and the password is kept as a salted SHA-256 hash. That keeps the plain password
 * out of storage but is NOT real security: anyone with the browser profile can read the hash and
 * brute-force it offline, and a real service needs server-side auth with a slow KDF (argon2/bcrypt).
 */

const ACCOUNTS_KEY = 'accounts'
const SESSION_KEY = 'session'

export interface SignUpInput {
  name: string
  email: string
  phone: string
  username: string
  password: string
}

export type SignUpField = keyof SignUpInput

export const SIGNUP_FIELDS: SignUpField[] = ['name', 'email', 'phone', 'username', 'password']

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME = /^[A-Za-z0-9._-]{3,20}$/

/** Ten digits from whatever the user typed; a leading country code 1 on 11 digits is dropped. */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
}

export function validateSignUp(input: SignUpInput): Partial<Record<SignUpField, string>> {
  const errors: Partial<Record<SignUpField, string>> = {}
  if (input.name.trim().length < 2) errors.name = 'Enter your name.'
  if (!EMAIL.test(input.email.trim())) errors.email = 'Enter a valid email address.'
  if (normalizePhone(input.phone).length !== 10) errors.phone = 'Enter a 10-digit phone number.'
  if (!USERNAME.test(input.username)) errors.username = 'Use 3–20 letters, numbers, dots, dashes or underscores.'
  if (input.password.length < 8 || !/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
    errors.password = 'Use at least 8 characters, with a letter and a number.'
  }
  return errors
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', data)))
}

const loadAccounts = () => readJSON<Record<string, Account>>(ACCOUNTS_KEY, {})

export const hasAccounts = () => Object.keys(loadAccounts()).length > 0

/** Lowercase usernames of every account in this browser. */
export const accountUsernames = () => Object.keys(loadAccounts())

export type CreateResult = { ok: true; account: Account } | { ok: false; error: 'username_taken' }

/** Stores a new account. Usernames are unique case-insensitively. Expects input that passed `validateSignUp`. */
export async function createAccount(input: SignUpInput): Promise<CreateResult> {
  const username = input.username.trim()
  const key = username.toLowerCase()
  if (loadAccounts()[key]) return { ok: false, error: 'username_taken' }

  const passwordSalt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  const account: Account = {
    name: input.name.trim(),
    email: input.email.trim(),
    phone: normalizePhone(input.phone),
    username,
    passwordSalt,
    passwordHash: await hashPassword(input.password, passwordSalt),
  }
  // Re-read after the async hash so two tabs signing up the same name cannot both win.
  const accounts = loadAccounts()
  if (accounts[key]) return { ok: false, error: 'username_taken' }
  writeJSON(ACCOUNTS_KEY, { ...accounts, [key]: account })
  return { ok: true, account }
}

/** The account when the username and password match, else null. */
export async function verifyLogin(username: string, password: string): Promise<Account | null> {
  const account = loadAccounts()[username.trim().toLowerCase()]
  if (!account) return null
  return (await hashPassword(password, account.passwordSalt)) === account.passwordHash ? account : null
}

export function currentAccount(): Account | null {
  const username = readJSON<string | null>(SESSION_KEY, null)
  return (username && loadAccounts()[username]) || null
}

export function startSession(username: string): void {
  writeJSON(SESSION_KEY, username.toLowerCase())
}

export function endSession(): void {
  removeKey(SESSION_KEY)
}
