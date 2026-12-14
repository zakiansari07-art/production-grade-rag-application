import { config, resolveDocumentStatusUrl } from '../config'
import { ApiError } from '../lib/errors'
import { fileToBase64, validateFile } from '../lib/files'
import type { DocumentStatusResponse, UploadRequest, UploadResponse } from '../types/api'
import { authedRequest } from './client'
import { parseDocumentStatusResponse, parseUploadResponse } from './parsers'

const UPLOAD_TIMEOUT_MS = 120_000
const STATUS_TIMEOUT_MS = 15_000

export type UploadStage = 'encoding' | 'uploading' | 'queued'

export interface UploadHandlers {
  onStage?: (stage: UploadStage) => void
  signal?: AbortSignal
}

export async function uploadDocument(
  file: File,
  userId: string,
  handlers: UploadHandlers = {},
): Promise<UploadResponse> {
  const validation = validateFile(file, config.maxUploadMb)
  if (!validation.ok) {
    throw new ApiError('validation', validation.message)
  }

  handlers.onStage?.('encoding')
  const fileContent = await fileToBase64(file)

  if (handlers.signal?.aborted) {
    throw new ApiError('cancelled', 'The upload was cancelled.')
  }

  const body: UploadRequest = {
    file_name: file.name,
    mime_type: validation.mimeType,
    user_id: userId,
    file_content: fileContent,
  }

  handlers.onStage?.('uploading')
  const data = await authedRequest({
    method: 'POST',
    path: config.uploadPath,
    body,
    timeoutMs: UPLOAD_TIMEOUT_MS,
    signal: handlers.signal,
  })

  handlers.onStage?.('queued')
  return parseUploadResponse(data)
}

export async function fetchDocumentStatus(
  documentId: string,
  signal?: AbortSignal,
): Promise<DocumentStatusResponse | null> {
  const path = resolveDocumentStatusUrl(documentId)
  if (!path) return null

  const data = await authedRequest({
    method: 'GET',
    path,
    timeoutMs: STATUS_TIMEOUT_MS,
    signal,
  })

  return parseDocumentStatusResponse(data, documentId)
}

export function documentStatusAvailable(): boolean {
  return config.documentStatusPathTemplate !== null
}
