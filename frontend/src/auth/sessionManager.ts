import { refreshAuthToken } from '../api/authApi'
import { config } from '../config'
import { LAST_EMAIL_KEY, SESSION_STORAGE_KEY } from '../lib/constants'
import { ApiError, isApiError } from '../lib/errors'
import { isFiniteNumber, isNonEmptyString, isRecord } from '../lib/guards'
import { readClaims, validateClaims } from '../lib/jwt'
import { readJsonWithGuard, readStorage, removeStorage, writeJson, writeStorage } from '../lib/storage'
import type { LoginResponse, RefreshResponse } from '../types/api'
import type { AuthSession, AuthUser } from '../types/auth'

const REFRESH_WINDOW_MS = 60_000

function isAuthUser(value: unknown): value is AuthUser {
  return (
    isRecord(value) &&
    isNonEmptyString(value.sub) &&
    (value.email === null || typeof value.email === 'string') &&
    (value.name === null || typeof value.name === 'string')
  )
}

function isAuthSession(value: unknown): value is AuthSession {
  return (
    isRecord(value) &&
    isNonEmptyString(value.idToken) &&
    isNonEmptyString(value.accessToken) &&
    isNonEmptyString(value.refreshToken) &&
    isFiniteNumber(value.expiresAt) &&
    isAuthUser(value.user)
  )
}

let state: AuthSession | null = readJsonWithGuard(SESSION_STORAGE_KEY, isAuthSession)
let initialized = false
let initializationPromise: Promise<AuthSession | null> | null = null
let refreshPromise: Promise<AuthSession> | null = null
export type SessionEndReason = 'expired' | 'manual' | 'cross_tab'
let lastEndReason: SessionEndReason | null = null
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

function setState(next: AuthSession | null, persist = true): void {
  state = next
  if (persist) {
    if (next) {
      writeJson(SESSION_STORAGE_KEY, next)
    } else {
      removeStorage(SESSION_STORAGE_KEY)
    }
  }
  emit()
}

export function subscribeToSession(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getSessionSnapshot(): AuthSession | null {
  return state
}

export function getLastEmail(): string | null {
  const value = readStorage(LAST_EMAIL_KEY)
  return value && value.trim() !== '' ? value : null
}

function expiresAtFrom(expiresIn: number, jwtExp: number | null): number {
  const seconds = Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600
  const fromResponse = Date.now() + seconds * 1000
  return jwtExp === null ? fromResponse : Math.min(fromResponse, jwtExp * 1000)
}

export function saveLoginSession(response: LoginResponse, fallbackEmail: string): AuthSession {
  const claims = readClaims(response.id_token)
  if (!claims || !claims.sub) {
    throw new ApiError('server', 'Signed in, but the identity token could not be read.')
  }

  const claimIssues = validateClaims(claims, {
    userPoolId: config.cognitoUserPoolId,
    clientId: config.cognitoClientId,
  })
  if (claimIssues.length > 0) {
    throw new ApiError(
      'validation',
      `The sign-in token could not be validated (${claimIssues.join(', ')}). Check the Cognito configuration.`,
    )
  }

  const user: AuthUser = {
    sub: claims.sub,
    email: claims.email ?? fallbackEmail,
    name: claims.name,
  }

  const session: AuthSession = {
    idToken: response.id_token,
    accessToken: response.access_token,
    refreshToken: response.refresh_token,
    expiresAt: expiresAtFrom(response.expires_in, claims.exp),
    user,
  }

  writeStorage(LAST_EMAIL_KEY, user.email ?? fallbackEmail)
  setState(session)
  initialized = true
  return session
}

function applyRefresh(response: RefreshResponse): AuthSession {
  const current = state
  if (!current) {
    throw new ApiError('unauthorized', 'You are not signed in.')
  }

  const claims = readClaims(response.id_token)
  if (!claims || !claims.sub) {
    throw new ApiError('server', 'The refreshed identity token could not be read.')
  }

  const claimIssues = validateClaims(claims, {
    userPoolId: config.cognitoUserPoolId,
    clientId: config.cognitoClientId,
  })
  if (claimIssues.length > 0) {
    throw new ApiError('unauthorized', 'The refreshed session could not be validated.')
  }

  if (claims.sub !== current.user.sub) {
    clearSession('expired')
    throw new ApiError('unauthorized', 'The refreshed session belongs to a different user.')
  }

  const next: AuthSession = {
    ...current,
    idToken: response.id_token,
    accessToken: response.access_token,
    expiresAt: expiresAtFrom(response.expires_in, claims.exp),
    user: {
      sub: current.user.sub,
      email: claims.email ?? current.user.email,
      name: claims.name ?? current.user.name,
    },
  }

  setState(next)
  return next
}

async function performRefresh(): Promise<AuthSession> {
  if (!state) {
    throw new ApiError('unauthorized', 'You are not signed in.')
  }

  const refreshToken = state.refreshToken
  try {
    const response = await refreshAuthToken(refreshToken)
    if (!state) {
      throw new ApiError('unauthorized', 'You signed out while the session was refreshing.')
    }
    if (state.refreshToken !== refreshToken) {
      return state
    }
    return applyRefresh(response)
  } catch (error) {
    if (isApiError(error) && ['unauthorized', 'validation'].includes(error.kind)) {
      clearSession('expired')
    }
    throw error
  }
}

/**
 * Refreshes the session. Pass the ID token that received a 401 so concurrent
 * callers can reuse an already-refreshed session instead of refreshing twice.
 */
export function refreshSession(staleIdToken?: string): Promise<AuthSession> {
  if (staleIdToken !== undefined && state && state.idToken !== staleIdToken) {
    return Promise.resolve(state)
  }
  if (!state) {
    return Promise.reject(new ApiError('unauthorized', 'You are not signed in.'))
  }
  if (!refreshPromise) {
    refreshPromise = performRefresh().finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

export async function getValidIdToken(): Promise<string> {
  if (!state) {
    throw new ApiError('unauthorized', 'You are not signed in.')
  }
  if (state.expiresAt - Date.now() <= REFRESH_WINDOW_MS) {
    const next = await refreshSession()
    return next.idToken
  }
  return state.idToken
}

export async function refreshIfExpiring(thresholdMs = 5 * 60_000): Promise<void> {
  if (!state) return
  if (state.expiresAt - Date.now() <= thresholdMs) {
    await refreshSession()
  }
}

export function initializeSession(): Promise<AuthSession | null> {
  if (initialized) return Promise.resolve(state)
  if (!initializationPromise) {
    initializationPromise = (async () => {
      if (!state) {
        initialized = true
        return null
      }
      if (state.expiresAt - Date.now() <= REFRESH_WINDOW_MS) {
        try {
          await refreshSession()
        } catch (error) {
          // A network or server failure should not discard a refresh token.
          // Only an explicit auth rejection ends the session.
          if (isApiError(error) && ['unauthorized', 'validation'].includes(error.kind)) {
            clearSession('expired')
            initialized = true
            return null
          }
        }
      }
      initialized = true
      return state
    })()
  }
  return initializationPromise
}

export function clearSession(reason: SessionEndReason = 'manual'): void {
  lastEndReason = reason
  setState(null)
  initialized = true
}

/** Reads and resets why the last session ended, so a notice is shown only once. */
export function consumeSessionEndReason(): SessionEndReason | null {
  const reason = lastEndReason
  lastEndReason = null
  return reason
}

/** Keeps multiple tabs in sync when another tab signs in or out. */
export function initCrossTabSessionSync(): () => void {
  const handler = (event: StorageEvent): void => {
    if (event.key !== null && event.key !== SESSION_STORAGE_KEY) return
    const next = readJsonWithGuard(SESSION_STORAGE_KEY, isAuthSession)
    if (!next) {
      if (state !== null) {
        lastEndReason = 'cross_tab'
        setState(null, false)
      }
      return
    }
    if (!state || state.idToken !== next.idToken) {
      setState(next, false)
    }
  }

  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener('storage', handler)
  }
}
