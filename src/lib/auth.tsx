import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, ApiError, authApi, errorMessage, type AuthProviders, type Profile, type User } from './api'

interface AuthState {
  user: User | null
  profile: Profile | null
  loading: boolean
  emailVerified: boolean
  providers: AuthProviders
  refresh: () => Promise<void>
  login: (email: string, password: string) => Promise<{ accountRestored?: boolean }>
  signup: (email: string, password: string, fullName?: string) => Promise<void>
  logout: () => Promise<void>
  setProfile: (p: Profile) => void
}

const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [emailVerified, setEmailVerified] = useState(true)
  const [providers, setProviders] = useState<AuthProviders>({ google: false, password: true })

  const refresh = useCallback(async () => {
    try {
      const r = await api.get<{ user: User; profile: Profile; emailVerified?: boolean }>('/auth/me')
      setUser(r.user); setProfile(r.profile); setEmailVerified(r.emailVerified ?? true)
    } catch (e) {
      if (!(e instanceof ApiError) || e.status !== 401) console.warn('auth/me failed', e)
      setUser(null); setProfile(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => { authApi.providers().then(setProviders).catch(() => undefined) }, [])

  const value = useMemo<AuthState>(() => ({
    user, profile, loading, emailVerified, providers, refresh, setProfile,
    async login(email, password) {
      const r = await api.post<{ user: User; accountRestored?: boolean }>('/auth/login', { email, password })
      setUser(r.user)
      await refresh()
      return { accountRestored: r.accountRestored }
    },
    async signup(email, password, fullName) {
      const r = await api.post<{ user: User }>('/auth/signup', { email, password, fullName: fullName || undefined })
      setUser(r.user)
      await refresh()
    },
    async logout() {
      await api.post('/auth/logout').catch(() => undefined)
      setUser(null); setProfile(null)
    },
  }), [user, profile, loading, emailVerified, providers, refresh])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be used inside <AuthProvider>')
  return c
}

/** Display name: profile full name, else the part of the email before @. */
export function displayName(user: User | null, profile: Profile | null) {
  return profile?.fullName?.trim() || user?.email.split('@')[0] || 'You'
}

/** Redirects to /login?next=… when signed out; to /app when the role is not enough. */
export function RequireAuth({ children, role }: { children: ReactNode; role?: 'admin' }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <div className="min-h-[50vh] grid place-items-center text-[13px] text-ink-3">Loading…</div>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />
  if (role === 'admin' && user.role !== 'admin') return <Navigate to="/app" replace />
  return <>{!loc.pathname.startsWith('/app/interviews/live') && <VerifyEmailBanner />}{children}</>
}

/** Quiet notice for unverified accounts. The app stays usable. */
export function VerifyEmailBanner() {
  const { user, emailVerified } = useAuth()
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | string>('idle')
  const [hidden, setHidden] = useState(false)
  if (!user || emailVerified || hidden) return null
  const resend = () => {
    setState('busy')
    authApi.resendVerification().then(() => setState('sent')).catch((e) => setState(authErrorMessage(e)))
  }
  return (
    <div role="status" className="border-b border-line bg-paper px-4 py-2 text-[13px] text-ink-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
      <span>Please confirm your email, {user.email}. We sent you a link.</span>
      {state === 'sent' ? <span className="text-good">Sent. Check your inbox.</span>
        : <button type="button" onClick={resend} disabled={state === 'busy'} className="underline underline-offset-2 text-ink hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm disabled:opacity-60">Resend link</button>}
      {state !== 'idle' && state !== 'busy' && state !== 'sent' && <span className="text-bad">{state}</span>}
      <button type="button" onClick={() => setHidden(true)} aria-label="Dismiss email confirmation notice" className="text-ink-3 hover:text-ink focus-visible:outline-2 rounded-sm">Dismiss</button>
    </div>
  )
}

/** Error wording for auth screens (adds rate-limit and network cases). */
export function authErrorMessage(e: unknown): string {
  if (e instanceof ApiError && e.status === 429) return 'Too many attempts. Wait a minute and try again.'
  return errorMessage(e)
}

/** Messages for /login?error=… set by the Google sign-in callback. */
export const oauthErrors: Record<string, string> = {
  google_denied: 'Google sign-in was cancelled. You can try again or use your email and password.',
  oauth_state: 'Your Google sign-in session expired or did not match. Please try again.',
  google_failed: 'Google sign-in did not complete. Please try again.',
  google_email_unverified: 'Your Google account email is not verified, so we cannot use it to sign you in.',
  google_not_configured: 'Google sign-in is not set up on this server. Use your email and password.',
}

/** Server password policy, shown live on signup and reset. */
export const passwordRules = [
  { id: 'len', label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { id: 'email', label: 'Not the same as your email', test: (p: string, email: string) => !!p && p.trim().toLowerCase() !== email.trim().toLowerCase() },
]

/** Safe in-app redirect target from ?next= (only relative paths). */
export function nextPath(search: string, fallback = '/app') {
  const n = new URLSearchParams(search).get('next')
  return n && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') && !/[\u0000-\u001f\\]/.test(n) ? n : fallback
}
