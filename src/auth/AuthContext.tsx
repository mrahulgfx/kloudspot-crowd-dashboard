import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { setAuthToken, setUnauthorizedHandler } from '../api/client'
import { login as loginRequest } from '../api/endpoints'

const STORAGE_KEY = 'cms.session'

/** sessionStorage flag set when the user logs out on purpose. */
export const LOGGED_OUT_KEY = 'cms.loggedOut'

interface Session {
  token: string
  email: string
  expiresAt: number | null
}

interface AuthState {
  session: Session | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

/** Reads `exp` from the JWT payload without verifying it (the server does that). */
function tokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number }
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Session
    if (!s.token || (s.expiresAt && s.expiresAt <= Date.now())) return null
    return s
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => {
    const s = loadSession()
    setAuthToken(s?.token ?? null)
    return s
  })

  const logout = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setAuthToken(null)
    setSession(null)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const { token } = await loginRequest(email, password)
    const next: Session = { token, email, expiresAt: tokenExpiry(token) }
    // sessionStorage: the session ends when the tab closes and is never written to logs.
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    setAuthToken(token)
    setSession(next)
  }, [])

  // Any 401 from a protected call ends the session.
  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  // Sign out when the JWT expires.
  useEffect(() => {
    if (!session?.expiresAt) return
    const ms = session.expiresAt - Date.now()
    const id = window.setTimeout(logout, Math.max(0, Math.min(ms, 2 ** 31 - 1)))
    return () => window.clearTimeout(id)
  }, [session, logout])

  const value = useMemo(() => ({ session, login, logout }), [session, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
