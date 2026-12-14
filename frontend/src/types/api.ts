import type { ModelName } from '../lib/models'

/* -------------------------------------------------------------------------- */
/* Auth Handler Lambda (/auth)                                                */
/* -------------------------------------------------------------------------- */

export interface RegisterRequest {
  operation: 'register'
  email: string
  password: string
  name?: string
}

export interface RegisterResponse {
  message: string
  user_id: string | null
}

export interface LoginRequest {
  operation: 'login'
  email: string
  password: string
}

export interface LoginResponse {
  message: string
  access_token: string
  id_token: string
  refresh_token: string
  expires_in: number
  token_type: string
}

export interface RefreshRequest {
  operation: 'refresh_token'
  refresh_token: string
}

export interface RefreshResponse {
  message: string
  access_token: string
  id_token: string
  expires_in: number
  token_type: string
}

export interface VerifyRequest {
  operation: 'verify'
  email: string
  confirmation_code: string
}

export interface ForgotPasswordRequest {
  operation: 'forgot_password'
  email: string
}

export interface ConfirmForgotPasswordRequest {
  operation: 'confirm_forgot_password'
  email: string
  confirmation_code: string
  new_password: string
}

export interface MessageResponse {
  message: string
  error_code?: string
}

/* -------------------------------------------------------------------------- */
/* Query Processor Lambda (/query)                                            */
/* -------------------------------------------------------------------------- */

export interface QueryRequest {
  query: string
  user_id: string
  ground_truth?: string
  enable_evaluation: boolean
  model_name: ModelName
  web_search_with_mcp: boolean
  mcp_server_url: string | null
}

export interface RetrievedChunk {
  chunk_id: string
  document_id: string
  user_id: string
  content: string
  metadata: unknown
  file_name: string
  similarity_score: number
}

export interface RagAssessment {
  needs_web_search: boolean
  reason: string
  confidence: number
  context_length: number
  max_similarity: number | null
  avg_similarity: number | null
}

export interface McpWebSearch {
  used: boolean
  data: unknown
  error: string | null
  client_type: string
}

export interface QueryMetadata {
  force_web_search: boolean
  mcp_server_url: string | null
  mcp_client_type: string
}

export interface QueryResponse {
  query: string
  response: string
  traditional_rag: {
    results: RetrievedChunk[]
    count: number
    assessment: RagAssessment
  }
  mcp_web_search: McpWebSearch
  evaluation: Record<string, number>
  metadata: QueryMetadata
}

/* -------------------------------------------------------------------------- */
/* Upload Handler Lambda (/upload)                                            */
/* -------------------------------------------------------------------------- */

export interface UploadRequest {
  file_name: string
  mime_type: string
  user_id: string
  /** Base64 payload without a data: URL prefix. */
  file_content: string
}

export interface UploadResponse {
  message: string
  document_id: string
  file_name: string
}

/* -------------------------------------------------------------------------- */
/* Optional document status endpoint                                          */
/* -------------------------------------------------------------------------- */

/** Normalized from the backend's uploaded/processing/processed/failed values. */
export type DocumentStatus = 'processing' | 'indexed' | 'failed'

export interface DocumentStatusResponse {
  document_id: string
  file_name: string | null
  status: DocumentStatus
  num_chunks: number | null
  error: string | null
}
