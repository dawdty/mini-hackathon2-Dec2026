/** localStorage helpers. Storage can be blocked or full, so every access is guarded and failures degrade to "not saved". */

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage unavailable: progress just won't persist
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // storage unavailable: nothing to remove
  }
}

export type UserKeyName = 'prefs' | 'decisions' | 'unseen'

/** Storage key for one account's data, so accounts in the same browser never see each other's. */
export const userKey = (username: string, name: UserKeyName) => `hm:${username.toLowerCase()}:${name}`
