export type Route = 'signup' | 'login' | 'preferences' | 'discover' | 'matched' | 'settings' | 'builders'

const ROUTES: readonly Route[] = ['signup', 'login', 'preferences', 'discover', 'matched', 'settings', 'builders']

export const routeHash = (r: Route) => `#/${r}`

function parseHash(hash: string): Route | null {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0]
  return ROUTES.find((r) => r === name) ?? null
}

export interface RouteContext {
  loggedIn: boolean
  hasPrefs: boolean
  /** Whether any account exists in this browser; decides login vs signup for visitors. */
  hasAccounts: boolean
}

/** The route the app should actually show for a hash, given who is signed in and what they have set up. */
export function resolveRoute(hash: string, { loggedIn, hasPrefs, hasAccounts }: RouteContext): Route {
  const wanted = parseHash(hash)
  // Unlisted and open to anyone: reachable by typing the hash, never redirected.
  if (wanted === 'builders') return wanted
  if (!loggedIn) {
    if (wanted === 'signup' || wanted === 'login') return wanted
    return hasAccounts ? 'login' : 'signup'
  }
  if (!hasPrefs) return 'preferences'
  return wanted === null || wanted === 'signup' || wanted === 'login' ? 'discover' : wanted
}
