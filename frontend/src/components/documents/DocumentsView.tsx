import { useState } from 'react'
import { useDocuments } from '../../hooks/useDocuments'
import type { AuthUser } from '../../types/auth'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { BookIcon, InfoIcon, TrashIcon } from '../ui/icons'
import { DocumentRow } from './DocumentRow'
import { UploadPanel } from './UploadPanel'

export function DocumentsView({ user }: { user: AuthUser }) {
  const {
    documents,
    upload,
    refreshStatus,
    clearHistory,
    uploadError,
    uploadNotice,
    clearUploadError,
    clearUploadNotice,
    statusAvailable,
    isUploading,
  } = useDocuments(user.sub)
  const [confirmingClear, setConfirmingClear] = useState(false)

  const handleUpload = async (file: File): Promise<boolean> => {
    setConfirmingClear(false)
    return upload(file)
  }

  const processingCount = documents.filter((record) => record.status === 'processing').length
  const indexedCount = documents.filter((record) => record.status === 'indexed').length

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl font-medium tracking-tight text-ink sm:text-2xl">Documents</h1>
          <p className="text-sm leading-6 text-muted">
            Upload files to your private library. New uploads become searchable once indexing
            finishes.
          </p>
        </div>
        {documents.length > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmingClear(true)}
            leftIcon={<TrashIcon className="size-3.5" />}
            className="text-muted"
          >
            Clear list
          </Button>
        ) : null}
      </div>

      <div className="mt-5 space-y-3">
        {uploadError ? (
          <Alert tone="error" title="Upload failed" onDismiss={clearUploadError}>
            {uploadError}
          </Alert>
        ) : null}
        {uploadNotice ? (
          <Alert tone="success" onDismiss={clearUploadNotice}>
            {uploadNotice}
          </Alert>
        ) : null}
        {confirmingClear ? (
          <Alert
            tone="warning"
            title="Remove this upload list?"
            action={
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    clearHistory()
                    setConfirmingClear(false)
                  }}
                >
                  Remove from this browser
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmingClear(false)}>
                  Cancel
                </Button>
              </div>
            }
          >
            This clears the local upload history only. Files already stored in AWS are not deleted.
          </Alert>
        ) : null}
      </div>

      <div className="mt-5">
        <UploadPanel onUpload={handleUpload} isUploading={isUploading} />
      </div>

      {!statusAvailable ? (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-stone-50 px-3 py-2 text-[11px] leading-5 text-muted">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0 text-stone-500" />
          Background indexing is not confirmable from the browser: this deployment does not expose a
          document status endpoint. Uploads stay in <span className="font-medium">Processing</span>{' '}
          until you verify them in the backend.
        </p>
      ) : (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-stone-50 px-3 py-2 text-[11px] leading-5 text-muted">
          <InfoIcon className="mt-0.5 size-3.5 shrink-0 text-stone-500" />
          Indexing runs asynchronously from an S3 event. Status is polled automatically while the
          list is open.
        </p>
      )}

      <section className="mt-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold tracking-tight text-ink">
            In this browser
            <span className="ml-2 font-normal text-muted">
              {documents.length} {documents.length === 1 ? 'upload' : 'uploads'}
            </span>
          </h2>
          {documents.length > 0 ? (
            <p className="text-[11px] text-muted">
              {processingCount > 0 ? `${processingCount} processing` : null}
              {processingCount > 0 && indexedCount > 0 ? ' · ' : null}
              {indexedCount > 0 ? `${indexedCount} indexed` : null}
            </p>
          ) : null}
        </div>

        {documents.length === 0 ? (
          <div className="mt-3 flex flex-col items-center justify-center rounded-2xl border border-line bg-panel/60 px-6 py-12 text-center">
            <span className="inline-flex size-11 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
              <BookIcon className="size-5" />
            </span>
            <p className="mt-3 text-sm font-medium text-ink">No documents uploaded yet</p>
            <p className="mt-1 max-w-sm text-xs leading-5 text-muted">
              Add a PDF, text, Markdown, CSV, or JSON file above. Then ask a question in Chat to
              search it.
            </p>
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {documents.map((record) => (
              <DocumentRow
                key={record.localId}
                record={record}
                statusAvailable={statusAvailable}
                onRefresh={refreshStatus}
              />
            ))}
          </ul>
        )}

        <p className="mt-4 text-[11px] leading-5 text-stone-500">
          This list is stored in your browser for this account. It is not a server-side document
          inventory.
        </p>
      </section>
    </div>
  )
}
