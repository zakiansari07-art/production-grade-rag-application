import { DEFAULT_MODEL, isModelName, type ModelName } from './lib/models'

export interface AppConfig {
  apiBaseUrl: string
  authPath: string
  queryPath: string
  uploadPath: string
  documentStatusPathTemplate: string | null
  cognitoUserPoolId: string | null
  cognitoClientId: string | null
  defaultModel: ModelName
  evaluationDefault: boolean
  maxUploadMb: number
}

const env = import.meta.env

function clean(value: string | undefined): string {
  return (value ?? '').trim()
}

function cleanBaseUrl(value: string | undefined): string {
  return clean(value).replace(/\/+$/, '')
}

function cleanPath(value: string | undefined, fallback: string): string {
  const path = clean(value)
  return path.length > 0 ? path : fallback
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  const normalized = clean(value).toLowerCase()
  if (normalized === '') return fallback
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true
  if (['false', '0', 'no', 'off'].includes(normalized)) return false
  return fallback
}

function parseDecimal(value: string | undefined, fallback: number): number {
  const parsed = Number.parseFloat(clean(value))
  return Number.isFinite(parsed) ? parsed : fallback
}

function parseUploadLimit(value: string | undefined): number {
  const parsed = parseDecimal(value, 5)
  // API Gateway REST payloads are capped at 10 MB and base64 inflates by ~33%.
  return Math.min(Math.max(parsed, 1), 7)
}

const apiBaseUrl = cleanBaseUrl(env.VITE_API_BASE_URL)

export const config: AppConfig = {
  apiBaseUrl,
  authPath: cleanPath(env.VITE_AUTH_ENDPOINT, '/auth'),
  queryPath: cleanPath(env.VITE_QUERY_ENDPOINT, '/query'),
  uploadPath: cleanPath(env.VITE_UPLOAD_ENDPOINT, '/upload'),
  documentStatusPathTemplate: clean(env.VITE_DOCUMENT_STATUS_URL) || null,
  cognitoUserPoolId: clean(env.VITE_COGNITO_USER_POOL_ID) || null,
  cognitoClientId: clean(env.VITE_COGNITO_CLIENT_ID) || null,
  defaultModel: isModelName(env.VITE_DEFAULT_MODEL) ? env.VITE_DEFAULT_MODEL : DEFAULT_MODEL,
  evaluationDefault: parseBoolean(env.VITE_ENABLE_EVALUATION_DEFAULT, true),
  maxUploadMb: parseUploadLimit(env.VITE_MAX_UPLOAD_MB),
}

export const configIssues: string[] = []

if (apiBaseUrl === '') {
  configIssues.push(
    'VITE_API_BASE_URL is not set. Add the API Gateway stage invoke URL to your .env.local file.',
  )
} else if (!/^https?:\/\/[^/\s]+/i.test(apiBaseUrl)) {
  configIssues.push(
    'VITE_API_BASE_URL must be an absolute http(s) URL, for example https://abc.execute-api.us-east-1.amazonaws.com/dev.',
  )
}

export const isConfigured = configIssues.length === 0

/** Joins the API base URL with a route without dropping the API Gateway stage. */
export function resolveApiUrl(path: string, baseUrl: string = apiBaseUrl): string {
  const trimmed = path.trim()
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  const base = baseUrl.replace(/\/+$/, '')
  const suffix = trimmed.replace(/^\/+/, '')
  if (base === '') return suffix === '' ? '' : `/${suffix}`
  return suffix === '' ? base : `${base}/${suffix}`
}

export function resolveDocumentStatusUrl(documentId: string): string | null {
  const template = config.documentStatusPathTemplate
  if (!template) return null
  const encoded = encodeURIComponent(documentId)
  if (template.includes('{documentId}')) {
    return resolveApiUrl(template.replaceAll('{documentId}', encoded))
  }
  return resolveApiUrl(`${template.replace(/\/+$/, '')}/${encoded}`)
}
