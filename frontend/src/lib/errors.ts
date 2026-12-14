import { firstString, isRecord } from './guards'

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'unauthorized'
  | 'forbidden'
  | 'rate_limited'
  | 'validation'
  | 'blocked_prompt'
  | 'not_found'
  | 'server'
  | 'unknown'

interface ApiErrorOptions {
  status?: number | null
  code?: string | null
  requestId?: string | null
  retryable?: boolean
  cause?: unknown
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | null
  readonly code: string | null
  readonly requestId: string | null
  readonly retryable: boolean

  constructor(kind: ApiErrorKind, message: string, options: ApiErrorOptions = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause })
    this.name = 'ApiError'
    this.kind = kind
    this.status = options.status ?? null
    this.code = options.code ?? null
    this.requestId = options.requestId ?? null
    this.retryable =
      options.retryable ??
      ['network', 'timeout', 'rate_limited', 'server', 'unknown'].includes(kind)
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

const PROMPT_GUARD_CODE = /^(PROMPT_BLOCKED|BLOCKED_PROMPT|PROMPT_GUARD|GUARDRAIL_BLOCKED|CONTENT_FILTERED)$/i
const PROMPT_GUARD_MESSAGE =
  /(prompt\s*(guard|blocked|flagged)|blocked\s*prompt|flagged|unsafe|policy\s*violation|moderation|content\s*filter)/i

interface ErrorDetails {
  message: string | null
  code: string | null
}

function extractErrorDetails(body: unknown): ErrorDetails {
  if (typeof body === 'string') {
    return { message: cleanMessage(body), code: null }
  }
  if (!isRecord(body)) return { message: null, code: null }

  const nestedError = isRecord(body.error) ? body.error : null
  const message = firstString(
    body.message,
    body.Message,
    body.errorMessage,
    nestedError?.message,
    typeof body.error === 'string' ? body.error : null,
  )
  const code = firstString(body.error_code, body.errorCode, body.code, nestedError?.code)

  return { message: message ? cleanMessage(message) : null, code }
}

function cleanMessage(value: string): string | null {
  const withoutTags = value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
  if (withoutTags === '') return null
  return withoutTags.length > 300 ? `${withoutTags.slice(0, 297)}…` : withoutTags
}

export function isPromptRejection(status: number, code: string | null, message: string | null): boolean {
  if (![400, 403, 422].includes(status)) return false
  if (code && PROMPT_GUARD_CODE.test(code)) return true
  return message !== null && PROMPT_GUARD_MESSAGE.test(message)
}

export function httpError(status: number, body: unknown, requestId: string | null): ApiError {
  const { message, code } = extractErrorDetails(body)

  if (isPromptRejection(status, code, message)) {
    return new ApiError('blocked_prompt', 'The request was flagged by the safety filter.', {
      status,
      code,
      requestId,
    })
  }

  switch (status) {
    case 400:
    case 409:
    case 422:
      return new ApiError('validation', message ?? 'The request could not be processed.', {
        status,
        code,
        requestId,
      })
    case 401:
      return new ApiError('unauthorized', 'Your session has expired. Please sign in again.', {
        status,
        code,
        requestId,
      })
    case 403:
      return new ApiError('forbidden', 'You do not have access to this resource.', {
        status,
        code,
        requestId,
      })
    case 404:
      return new ApiError('not_found', 'The requested resource was not found.', {
        status,
        code,
        requestId,
      })
    case 408:
    case 504:
      return new ApiError('timeout', 'The service took too long to respond.', {
        status,
        code,
        requestId,
        retryable: true,
      })
    case 429:
      return new ApiError('rate_limited', 'Too many requests were sent. Please wait a moment.', {
        status,
        code,
        requestId,
      })
    default:
      if (status >= 500) {
        return new ApiError('server', 'The service ran into a problem.', {
          status,
          code,
          requestId,
        })
      }
      return new ApiError('unknown', message ?? `Request failed with status ${status}.`, {
        status,
        code,
        requestId,
      })
  }
}

export interface ErrorPresentation {
  title: string
  message: string
  tone: 'error' | 'warning' | 'info'
  canRetry: boolean
  technical: string | null
}

export function describeError(error: unknown): ErrorPresentation {
  if (!isApiError(error)) {
    return {
      title: 'Something went wrong',
      message: 'An unexpected error occurred. Please try again.',
      tone: 'error',
      canRetry: true,
      technical: error instanceof Error ? error.message : null,
    }
  }

  const technical = [
    error.kind,
    error.status === null ? null : `HTTP ${error.status}`,
    error.code,
    error.requestId ? `request ${error.requestId}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  switch (error.kind) {
    case 'blocked_prompt':
      return {
        title: 'Question flagged',
        message:
          'This question was flagged by the safety filter. Try rephrasing it without sensitive or restricted content.',
        tone: 'warning',
        canRetry: true,
        technical,
      }
    case 'unauthorized':
      return {
        title: 'Session expired',
        message: 'Please sign in again to continue.',
        tone: 'warning',
        canRetry: false,
        technical,
      }
    case 'forbidden':
      return {
        title: 'Access denied',
        message: 'Your account does not have access to this resource.',
        tone: 'error',
        canRetry: false,
        technical,
      }
    case 'network':
      return {
        title: 'Cannot reach the service',
        message: 'Check your internet connection and the API configuration, then try again.',
        tone: 'error',
        canRetry: true,
        technical,
      }
    case 'timeout':
      return {
        title: 'Request timed out',
        message:
          'The service took longer than expected. Try again in a moment.',
        tone: 'warning',
        canRetry: true,
        technical,
      }
    case 'cancelled':
      return {
        title: 'Request stopped',
        message: 'The request was cancelled before a response arrived.',
        tone: 'info',
        canRetry: true,
        technical,
      }
    case 'rate_limited':
      return {
        title: 'Too many requests',
        message: 'Please wait a moment before trying again.',
        tone: 'warning',
        canRetry: true,
        technical,
      }
    case 'validation':
      return {
        title: 'Please check the request',
        message: error.message,
        tone: 'warning',
        canRetry: true,
        technical,
      }
    case 'not_found':
      return {
        title: 'Not found',
        message: 'The requested resource could not be found.',
        tone: 'error',
        canRetry: false,
        technical,
      }
    case 'server':
      return {
        title: 'Something went wrong',
        message: 'The service ran into a problem. Please try again in a moment.',
        tone: 'error',
        canRetry: true,
        technical,
      }
    case 'unknown':
      return {
        title: 'Something went wrong',
        message: error.message || 'An unexpected error occurred. Please try again.',
        tone: 'error',
        canRetry: true,
        technical,
      }
  }
}

export function isUnconfirmedUserError(error: unknown): boolean {
  if (!isApiError(error)) return false
  if (error.code === 'UserNotConfirmed') return true
  return /not\s*confirmed|verify\s*your\s*email/i.test(error.message)
}
