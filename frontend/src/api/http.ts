import { resolveApiUrl } from '../config'
import { ApiError, httpError } from '../lib/errors'
import { parseJson } from '../lib/guards'

export type HttpMethod = 'GET' | 'POST'

export interface RawRequestOptions {
  method?: HttpMethod
  path: string
  body?: unknown
  headers?: Record<string, string>
  timeoutMs: number
  signal?: AbortSignal
}

export interface RawResponse {
  status: number
  data: unknown
  requestId: string | null
}

export async function rawRequest(options: RawRequestOptions): Promise<RawResponse> {
  const controller = new AbortController()
  const externalSignal = options.signal
  let timedOut = false

  const timer = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, options.timeoutMs)

  const onExternalAbort = (): void => {
    controller.abort()
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true })
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  }
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  try {
    const response = await fetch(resolveApiUrl(options.path), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
    })

    const text = await response.text()
    const data: unknown = text === '' ? null : parseJson(text)
    const requestId =
      response.headers.get('x-amzn-requestid') ??
      response.headers.get('x-amz-apigw-id') ??
      null

    if (!response.ok) {
      throw httpError(response.status, data, requestId)
    }

    return { status: response.status, data, requestId }
  } catch (error) {
    if (error instanceof ApiError) throw error
    if (timedOut) {
      throw new ApiError('timeout', 'The request timed out.', { cause: error })
    }
    if (externalSignal?.aborted) {
      throw new ApiError('cancelled', 'The request was cancelled.', { cause: error })
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiError('cancelled', 'The request was cancelled.', { cause: error })
    }
    if (error instanceof TypeError) {
      throw new ApiError('network', 'The API could not be reached.', { cause: error })
    }
    throw new ApiError('unknown', 'The request failed unexpectedly.', { cause: error })
  } finally {
    window.clearTimeout(timer)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }
}
