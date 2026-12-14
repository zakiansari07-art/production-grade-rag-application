import { ApiError } from '../lib/errors'
import {
  asArray,
  asBoolean,
  asNullableNumber,
  asNullableString,
  asNumber,
  asRecord,
  asString,
  isNonEmptyString,
  isRecord,
} from '../lib/guards'
import type {
  DocumentStatusResponse,
  LoginResponse,
  MessageResponse,
  QueryResponse,
  RagAssessment,
  RefreshResponse,
  RegisterResponse,
  RetrievedChunk,
  UploadResponse,
} from '../types/api'

function malformed(what: string): ApiError {
  return new ApiError('server', `The service returned an unexpected ${what} response.`)
}

function requireRecord(value: unknown, what: string): Record<string, unknown> {
  if (!isRecord(value)) throw malformed(what)
  return value
}

function requireString(value: unknown, what: string): string {
  if (!isNonEmptyString(value)) throw malformed(what)
  return value
}

export function parseLoginResponse(value: unknown): LoginResponse {
  const root = requireRecord(value, 'sign-in')
  return {
    message: asString(root.message, 'Signed in.'),
    access_token: requireString(root.access_token, 'sign-in'),
    id_token: requireString(root.id_token, 'sign-in'),
    refresh_token: requireString(root.refresh_token, 'sign-in'),
    expires_in: asNumber(root.expires_in, 3600),
    token_type: asString(root.token_type, 'Bearer'),
  }
}

export function parseRefreshResponse(value: unknown): RefreshResponse {
  const root = requireRecord(value, 'token refresh')
  return {
    message: asString(root.message, 'Session refreshed.'),
    access_token: requireString(root.access_token, 'token refresh'),
    id_token: requireString(root.id_token, 'token refresh'),
    expires_in: asNumber(root.expires_in, 3600),
    token_type: asString(root.token_type, 'Bearer'),
  }
}

export function parseRegisterResponse(value: unknown): RegisterResponse {
  const root = requireRecord(value, 'registration')
  return {
    message: asString(root.message, 'Account created. Check your email for a verification code.'),
    user_id: asNullableString(root.user_id),
  }
}

export function parseMessageResponse(value: unknown, fallback: string): MessageResponse {
  const root = requireRecord(value, 'message')
  return {
    message: asString(root.message, fallback),
    error_code: asNullableString(root.error_code) ?? undefined,
  }
}

function parseChunk(value: unknown): RetrievedChunk {
  const root = asRecord(value)
  return {
    chunk_id: asString(root.chunk_id),
    document_id: asString(root.document_id),
    user_id: asString(root.user_id),
    content: asString(root.content),
    metadata: root.metadata ?? null,
    file_name: asString(root.file_name, 'Untitled document'),
    similarity_score: asNumber(root.similarity_score, 0),
  }
}

function parseAssessment(value: unknown): RagAssessment {
  const root = asRecord(value)
  return {
    needs_web_search: asBoolean(root.needs_web_search, false),
    reason: asString(root.reason),
    confidence: asNumber(root.confidence, 0),
    context_length: asNumber(root.context_length, 0),
    max_similarity: asNullableNumber(root.max_similarity),
    avg_similarity: asNullableNumber(root.avg_similarity),
  }
}

export function parseQueryResponse(value: unknown): QueryResponse {
  const root = requireRecord(value, 'query')
  if (typeof root.response !== 'string') throw malformed('query')
  const response = root.response
  const traditional = asRecord(root.traditional_rag)
  const results = asArray(traditional.results).filter(isRecord).map(parseChunk)
  const mcp = asRecord(root.mcp_web_search)
  const metadata = asRecord(root.metadata)
  const evaluationRoot = asRecord(root.evaluation)

  const evaluation: Record<string, number> = {}
  for (const [key, score] of Object.entries(evaluationRoot)) {
    if (typeof score === 'number' && Number.isFinite(score)) {
      evaluation[key] = score
    }
  }

  return {
    query: asString(root.query),
    response,
    traditional_rag: {
      results,
      count: asNumber(traditional.count, results.length),
      assessment: parseAssessment(traditional.assessment),
    },
    mcp_web_search: {
      used: asBoolean(mcp.used, false),
      data: mcp.data ?? null,
      error: asNullableString(mcp.error),
      client_type: asString(mcp.client_type),
    },
    evaluation,
    metadata: {
      force_web_search: asBoolean(metadata.force_web_search, false),
      mcp_server_url: asNullableString(metadata.mcp_server_url),
      mcp_client_type: asString(metadata.mcp_client_type),
    },
  }
}

export function parseUploadResponse(value: unknown): UploadResponse {
  const root = requireRecord(value, 'upload')
  return {
    message: asString(root.message, 'File uploaded successfully.'),
    document_id: requireString(root.document_id, 'upload'),
    file_name: asString(root.file_name, 'document'),
  }
}

export function parseDocumentStatusResponse(
  value: unknown,
  fallbackDocumentId: string,
): DocumentStatusResponse {
  const root = requireRecord(value, 'document status')
  const candidate = isRecord(root.document) ? root.document : root
  const rawStatus = asString(candidate.status).toLowerCase()

  let status: DocumentStatusResponse['status']
  if (['failed', 'error'].includes(rawStatus)) {
    status = 'failed'
  } else if (['processed', 'indexed', 'completed', 'success', 'ready'].includes(rawStatus)) {
    status = 'indexed'
  } else if (['uploaded', 'uploading', 'queued', 'pending'].includes(rawStatus)) {
    status = 'processing'
  } else if (rawStatus === 'processing') {
    status = 'processing'
  } else {
    throw malformed('document status')
  }

  return {
    document_id: asString(candidate.document_id, fallbackDocumentId),
    file_name: asNullableString(candidate.file_name),
    status,
    num_chunks: asNullableNumber(candidate.num_chunks),
    error: asNullableString(candidate.error),
  }
}
