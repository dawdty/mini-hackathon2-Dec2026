export interface Profile {
  name: string
  email: string
  username: string
}

export const DEFAULT_PROFILE: Profile = {
  name: 'Jordan Rivera',
  email: 'jordan.rivera@example.com',
  username: 'jrivera',
}

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem('profile')
    if (raw) return { ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<Profile>) }
  } catch {
    // unreadable storage or bad JSON: use defaults
  }
  return DEFAULT_PROFILE
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem('profile', JSON.stringify(p))
  } catch {
    // storage unavailable: profile just won't persist
  }
}
