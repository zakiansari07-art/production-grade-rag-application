import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import {
  confirmPasswordReset,
  login,
  register,
  requestPasswordReset,
  verifyEmail,
} from '../api/authApi'
import { isApiError } from '../lib/errors'
import type { AuthSession } from '../types/auth'
import {
  clearSession,
  consumeSessionEndReason,
  getSessionSnapshot,
  initCrossTabSessionSync,
  initializeSession,
  refreshIfExpiring,
  refreshSession,
  saveLoginSession,
  subscribeToSession,
} from './sessionManager'

export type AuthStatus = 'loading' | 'signed_out' | 'signed_in'

interface AuthContextValue {
  status: AuthStatus
  session: AuthSession | null
  notice: string | null
  clearNotice: () => void
  signIn: (email: string, password: string) => Promise<AuthSession>
  signUp: (email: string, password: string, name: string) => Promise<void>
  verify: (email: string, code: string) => Promise<string>
  forgotPassword: (email: string) => Promise<string>
  confirmReset: (email: string, code: string, password: string) => Promise<string>
  signOut: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const SESSION_EXPIRED_NOTICE = 'Your session expired. Please sign in again.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeToSession, getSessionSnapshot, getSessionSnapshot)
  const [hydrated, setHydrated] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const hadSessionRef = useRef(false)

  useEffect(() => {
    let active = true

    initializeSession()
      .then((next) => {
        if (active && !next && consumeSessionEndReason() === 'expired') {
          setNotice(SESSION_EXPIRED_NOTICE)
        }
      })
      .catch(() => {
        if (active) setNotice(SESSION_EXPIRED_NOTICE)
      })
      .finally(() => {
        if (active) setHydrated(true)
      })

    const disposeSync = initCrossTabSessionSync()
    return () => {
      active = false
      disposeSync()
    }
  }, [])

  // Show a single explanation when an active session ends on its own.
  useEffect(() => {
    if (session) {
      hadSessionRef.current = true
      return
    }
    if (!hadSessionRef.current) return
    hadSessionRef.current = false
    if (consumeSessionEndReason() === 'expired') {
      setNotice(SESSION_EXPIRED_NOTICE)
    }
  }, [session])

  const handleRefreshFailure = useCallback((error: unknown) => {
    if (isApiError(error) && ['unauthorized', 'validation'].includes(error.kind)) {
      clearSession('expired')
      setNotice(SESSION_EXPIRED_NOTICE)
    }
  }, [])

  // Refresh shortly before the ID token expires so requests do not fail mid-flight.
  useEffect(() => {
    if (!session) return

    const delay = Math.max(0, session.expiresAt - Date.now() - 60_000)
    const timer = window.setTimeout(() => {
      refreshSession().catch(handleRefreshFailure)
    }, delay)

    return () => window.clearTimeout(timer)
  }, [session, handleRefreshFailure])

  // Re-check the session when the user returns to the tab.
  useEffect(() => {
    if (!session) return

    const check = (): void => {
      refreshIfExpiring()
        .then(() => {
          setNotice((current) => (current === SESSION_EXPIRED_NOTICE ? null : current))
        })
        .catch(handleRefreshFailure)
    }

    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') check()
    }

    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [session, handleRefreshFailure])

  const signIn = useCallback(async (email: string, password: string) => {
    const response = await login(email, password)
    const next = saveLoginSession(response, email)
    setNotice(null)
    return next
  }, [])

  const signUp = useCallback(async (email: string, password: string, name: string) => {
    await register(email, password, name)
  }, [])

  const verify = useCallback(async (email: string, code: string) => {
    const response = await verifyEmail(email, code)
    return response.message
  }, [])

  const forgotPassword = useCallback(async (email: string) => {
    const response = await requestPasswordReset(email)
    return response.message
  }, [])

  const confirmReset = useCallback(async (email: string, code: string, password: string) => {
    const response = await confirmPasswordReset(email, code, password)
    return response.message
  }, [])

  const signOut = useCallback(() => {
    clearSession()
    setNotice(null)
  }, [])

  const clearNotice = useCallback(() => setNotice(null), [])

  const status: AuthStatus = hydrated ? (session ? 'signed_in' : 'signed_out') : 'loading'

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      notice,
      clearNotice,
      signIn,
      signUp,
      verify,
      forgotPassword,
      confirmReset,
      signOut,
    }),
    [status, session, notice, clearNotice, signIn, signUp, verify, forgotPassword, confirmReset, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return context
}
