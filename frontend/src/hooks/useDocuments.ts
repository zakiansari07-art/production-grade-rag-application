import { useCallback, useEffect, useRef, useState } from 'react'
import {
  documentStatusAvailable,
  fetchDocumentStatus,
  uploadDocument,
  type UploadStage,
} from '../api/documentApi'
import { documentsStorageKey } from '../lib/constants'
import { ApiError, describeError, isApiError } from '../lib/errors'
import { isRecord } from '../lib/guards'
import { readJsonWithGuard, writeJson } from '../lib/storage'

export type DocumentUiStatus = 'uploading' | 'processing' | 'indexed' | 'failed'

export interface DocumentRecord {
  localId: string
  documentId: string | null
  fileName: string
  size: number
  mimeType: string
  status: DocumentUiStatus
  stage: UploadStage | null
  uploadedAt: number
  updatedAt: number
  numChunks: number | null
  error: string | null
  statusError: string | null
  pollAttempts: number
}

const MAX_RECORDS = 50
const MAX_POLL_ATTEMPTS = 24
const POLL_INTERVAL_MS = 5000

const STATUSES: readonly DocumentUiStatus[] = ['uploading', 'processing', 'indexed', 'failed']
const STAGES: readonly UploadStage[] = ['encoding', 'uploading', 'queued']

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function isDocumentRecord(value: unknown): value is DocumentRecord {
  return (
    isRecord(value) &&
    typeof value.localId === 'string' &&
    isNullableString(value.documentId) &&
    typeof value.fileName === 'string' &&
    typeof value.size === 'number' &&
    typeof value.mimeType === 'string' &&
    typeof value.status === 'string' &&
    (STATUSES as readonly string[]).includes(value.status) &&
    (value.stage === null || (typeof value.stage === 'string' && (STAGES as readonly string[]).includes(value.stage))) &&
    typeof value.uploadedAt === 'number' &&
    typeof value.updatedAt === 'number' &&
    (value.numChunks === null || typeof value.numChunks === 'number') &&
    isNullableString(value.error) &&
    isNullableString(value.statusError) &&
    typeof value.pollAttempts === 'number'
  )
}

function isDocumentRecordArray(value: unknown): value is DocumentRecord[] {
  return Array.isArray(value) && value.every(isDocumentRecord)
}

function loadDocuments(userId: string): DocumentRecord[] {
  const stored = readJsonWithGuard(documentsStorageKey(userId), isDocumentRecordArray)
  if (!stored) return []
  return stored.slice(0, MAX_RECORDS)
}

function newLocalId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function useDocuments(userId: string) {
  const [documents, setDocuments] = useState<DocumentRecord[]>(() => loadDocuments(userId))
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadNotice, setUploadNotice] = useState<string | null>(null)
  const recordsRef = useRef(documents)
  const controllerRef = useRef<AbortController | null>(null)
  const suppressAbortErrorRef = useRef(false)

  useEffect(() => {
    recordsRef.current = documents
    writeJson(documentsStorageKey(userId), documents.slice(0, MAX_RECORDS))
  }, [documents, userId])

  useEffect(() => {
    return () => {
      suppressAbortErrorRef.current = true
      controllerRef.current?.abort()
    }
  }, [])

  const updateRecord = useCallback((localId: string, patch: Partial<DocumentRecord>) => {
    setDocuments((current) =>
      current.map((record) =>
        record.localId === localId
          ? { ...record, ...patch, updatedAt: Date.now() }
          : record,
      ),
    )
  }, [])

  const upload = useCallback(
    async (file: File): Promise<boolean> => {
      setUploadError(null)
      setUploadNotice(null)
      suppressAbortErrorRef.current = false

      const localId = newLocalId()
      const controller = new AbortController()
      controllerRef.current = controller

      const record: DocumentRecord = {
        localId,
        documentId: null,
        fileName: file.name,
        size: file.size,
        mimeType: file.type || '',
        status: 'uploading',
        stage: 'encoding',
        uploadedAt: Date.now(),
        updatedAt: Date.now(),
        numChunks: null,
        error: null,
        statusError: null,
        pollAttempts: 0,
      }

      setDocuments((current) => [record, ...current].slice(0, MAX_RECORDS))

      try {
        const response = await uploadDocument(file, userId, {
          signal: controller.signal,
          onStage: (stage) => {
            updateRecord(localId, { stage, status: 'uploading' })
          },
        })

        updateRecord(localId, {
          documentId: response.document_id,
          status: 'processing',
          stage: null,
          error: null,
          statusError: documentStatusAvailable()
            ? null
            : 'Indexing runs in the background. Status confirmation requires a backend status endpoint.',
        })
        setUploadNotice(`${response.file_name} was uploaded and queued for indexing.`)
        return true
      } catch (error) {
        if (controller.signal.aborted && suppressAbortErrorRef.current) {
          return false
        }
        const apiError =
          error instanceof ApiError
            ? error
            : new ApiError('unknown', 'The upload failed unexpectedly.', { cause: error })
        const presentation = describeError(apiError)

        updateRecord(localId, {
          status: 'failed',
          stage: null,
          error: presentation.message,
        })
        setUploadError(presentation.message)
        return false
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null
        }
      }
    },
    [updateRecord, userId],
  )

  const hasProcessing = documents.some(
    (record) =>
      record.status === 'processing' &&
      record.documentId !== null &&
      record.pollAttempts < MAX_POLL_ATTEMPTS,
  )

  useEffect(() => {
    if (!documentStatusAvailable() || !hasProcessing) return

    let cancelled = false

    const poll = async (): Promise<void> => {
      if (cancelled || document.visibilityState === 'hidden') return

      const targets = recordsRef.current.filter(
        (record) =>
          record.status === 'processing' &&
          record.documentId !== null &&
          record.pollAttempts < MAX_POLL_ATTEMPTS,
      )

      await Promise.allSettled(
        targets.map(async (record) => {
          if (!record.documentId) return
          try {
            const status = await fetchDocumentStatus(record.documentId)
            if (!status) return
            const attempts = record.pollAttempts + 1
            updateRecord(record.localId, {
              status: status.status,
              numChunks: status.num_chunks,
              error: status.status === 'failed' ? (status.error ?? 'Processing failed.') : null,
              statusError:
                status.status === 'processing' && attempts >= MAX_POLL_ATTEMPTS
                  ? 'Automatic checks paused. Use Check now to try again.'
                  : null,
              pollAttempts: attempts,
            })
          } catch (error) {
            if (cancelled) return
            const attempts = record.pollAttempts + 1
            const message =
              isApiError(error) && error.kind === 'unauthorized'
                ? 'Status check paused until you sign in again.'
                : attempts >= MAX_POLL_ATTEMPTS
                  ? 'Automatic checks paused. Use Check now to try again.'
                  : 'Status is temporarily unavailable.'
            updateRecord(record.localId, {
              statusError: message,
              pollAttempts: attempts,
            })
          }
        }),
      )
    }

    const firstTimer = window.setTimeout(() => {
      void poll()
    }, 2500)
    const interval = window.setInterval(() => {
      void poll()
    }, POLL_INTERVAL_MS)

    return () => {
      cancelled = true
      window.clearTimeout(firstTimer)
      window.clearInterval(interval)
    }
  }, [hasProcessing, updateRecord])

  const refreshStatus = useCallback(
    async (localId: string): Promise<void> => {
      const record = recordsRef.current.find((item) => item.localId === localId)
      if (!record?.documentId) return
      if (!documentStatusAvailable()) {
        updateRecord(localId, {
          statusError: 'No document status endpoint is configured.',
        })
        return
      }

      try {
        const status = await fetchDocumentStatus(record.documentId)
        if (!status) return
        updateRecord(localId, {
          status: status.status,
          numChunks: status.num_chunks,
          error: status.status === 'failed' ? (status.error ?? 'Processing failed.') : null,
          statusError: null,
          pollAttempts: 0,
        })
      } catch (error) {
        updateRecord(localId, {
          statusError:
            isApiError(error) && error.kind === 'unauthorized'
              ? 'Sign in again to check the status.'
              : 'Could not check the status right now.',
        })
      }
    },
    [updateRecord],
  )

  const clearUploadError = useCallback(() => setUploadError(null), [])
  const clearUploadNotice = useCallback(() => setUploadNotice(null), [])

  const clearHistory = useCallback(() => {
    suppressAbortErrorRef.current = true
    controllerRef.current?.abort()
    setDocuments([])
    setUploadError(null)
    setUploadNotice(null)
  }, [])

  return {
    documents,
    upload,
    refreshStatus,
    clearHistory,
    uploadError,
    uploadNotice,
    clearUploadError,
    clearUploadNotice,
    statusAvailable: documentStatusAvailable(),
    isUploading: documents.some((record) => record.status === 'uploading'),
  }
}
