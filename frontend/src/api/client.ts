import { clearSession, getValidIdToken, refreshSession } from '../auth/sessionManager'
import { ApiError, isApiError } from '../lib/errors'
import { rawRequest, type RawRequestOptions } from './http'

export type AuthedRequestOptions = Omit<RawRequestOptions, 'headers'> & {
  headers?: Record<string, string>
}

async function sendWithToken(options: AuthedRequestOptions, token: string): Promise<unknown> {
  const response = await rawRequest({
    ...options,
    headers: {
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  })
  return response.data
}

function expiredSession(cause: unknown): ApiError {
  return new ApiError('unauthorized', 'Your session has expired. Please sign in again.', {
    status: 401,
    cause,
  })
}

export async function authedRequest(options: AuthedRequestOptions): Promise<unknown> {
  const token = await getValidIdToken()

  try {
    return await sendWithToken(options, token)
  } catch (error) {
    if (!isApiError(error) || error.kind !== 'unauthorized') {
      throw error
    }

    let refreshed
    try {
      refreshed = await refreshSession(token)
    } catch (refreshError) {
      if (isApiError(refreshError) && ['unauthorized', 'validation'].includes(refreshError.kind)) {
        clearSession('expired')
        throw expiredSession(refreshError)
      }
      // Network/server failures should not discard a still-valid refresh token.
      throw refreshError
    }

    try {
      return await sendWithToken(options, refreshed.idToken)
    } catch (retryError) {
      if (isApiError(retryError) && retryError.kind === 'unauthorized') {
        clearSession('expired')
        throw expiredSession(retryError)
      }
      throw retryError
    }
  }
}
