import type { ModelName } from '../lib/models'

export interface AuthUser {
  sub: string
  email: string | null
  name: string | null
}

export interface AuthSession {
  idToken: string
  accessToken: string
  refreshToken: string
  /** Epoch milliseconds at which the ID token should be treated as expired. */
  expiresAt: number
  user: AuthUser
}

export interface ChatPreferences {
  model: ModelName
  evaluation: boolean
  webSearch: boolean
  mcpServerUrl: string
}
