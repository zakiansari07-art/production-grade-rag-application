import { useState } from 'react'
import type { DocumentRecord, DocumentUiStatus } from '../../hooks/useDocuments'
import { cn } from '../../lib/cn'
import { formatBytes, formatRelativeTime, shortId } from '../../lib/format'
import { Badge, type BadgeTone } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Spinner } from '../ui/Spinner'
import {
  AlertTriangleIcon,
  CheckIcon,
  FileTextIcon,
  RefreshIcon,
  ShieldAlertIcon,
  UploadIcon,
} from '../ui/icons'

const statusTone: Record<DocumentUiStatus, BadgeTone> = {
  uploading: 'accent',
  processing: 'warning',
  indexed: 'success',
  failed: 'danger',
}

const stageLabel: Record<NonNullable<DocumentRecord['stage']>, string> = {
  encoding: 'Preparing file',
  uploading: 'Uploading',
  queued: 'Finishing upload',
}

function StatusBadge({ record }: { record: DocumentRecord }) {
  if (record.status === 'uploading') {
    return (
      <Badge tone={statusTone.uploading} icon={<Spinner className="size-3" />}>
        {record.stage ? stageLabel[record.stage] : 'Uploading'}
      </Badge>
    )
  }
  if (record.status === 'processing') {
    return (
      <Badge tone={statusTone.processing} icon={<Spinner className="size-3" />}>
        Processing
      </Badge>
    )
  }
  if (record.status === 'indexed') {
    return (
      <Badge tone={statusTone.indexed} icon={<CheckIcon className="size-3" />}>
        Indexed
      </Badge>
    )
  }
  return (
    <Badge tone={statusTone.failed} icon={<AlertTriangleIcon className="size-3" />}>
      Failed
    </Badge>
  )
}

interface DocumentRowProps {
  record: DocumentRecord
  statusAvailable: boolean
  onRefresh: (localId: string) => Promise<void>
}

export function DocumentRow({ record, statusAvailable, onRefresh }: DocumentRowProps) {
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async (): Promise<void> => {
    setRefreshing(true)
    try {
      await onRefresh(record.localId)
    } finally {
      setRefreshing(false)
    }
  }

  const indexingNote =
    record.status === 'processing' && record.statusError !== null
      ? record.statusError
      : record.status === 'processing'
        ? 'Indexing runs in the background and can take a minute.'
        : null

  return (
    <li className="flex items-start gap-3 rounded-xl border border-line bg-panel px-3.5 py-3">
      <span
        className={cn(
          'mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg',
          record.status === 'failed'
            ? 'bg-rose-50 text-rose-500'
            : 'bg-stone-100 text-stone-500',
        )}
      >
        <FileTextIcon className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="truncate text-sm font-medium text-ink" title={record.fileName}>
            {record.fileName}
          </p>
          <StatusBadge record={record} />
        </div>

        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-muted">
          <span>{formatBytes(record.size)}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRelativeTime(record.uploadedAt)}</span>
          {record.documentId ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[10px] text-stone-500">
                {shortId(record.documentId, 12)}
              </span>
            </>
          ) : null}
          {record.numChunks !== null ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{record.numChunks.toLocaleString()} chunks</span>
            </>
          ) : null}
        </p>

        {record.status === 'uploading' && record.stage === 'encoding' ? (
          <p className="mt-1 text-[11px] leading-5 text-muted">Reading the file for upload…</p>
        ) : null}

        {indexingNote ? (
          <p className="mt-1 flex items-start gap-1.5 text-[11px] leading-5 text-muted">
            <ShieldAlertIcon className="mt-0.5 size-3.5 shrink-0 text-stone-500" />
            {indexingNote}
            {statusAvailable && record.status === 'processing' ? (
              <button
                type="button"
                onClick={() => {
                  void handleRefresh()
                }}
                disabled={refreshing}
                className="ml-1 inline-flex items-center gap-1 rounded text-[11px] font-medium text-accent-strong hover:underline disabled:opacity-60"
              >
                <RefreshIcon className={cn('size-3', refreshing && 'animate-spin')} />
                Check now
              </button>
            ) : null}
          </p>
        ) : null}

        {record.error ? (
          <p className="mt-1 text-[11px] leading-5 text-rose-600">{record.error}</p>
        ) : null}

        {record.status === 'failed' ? (
          <p className="mt-1 flex items-center gap-1.5 text-[11px] leading-5 text-muted">
            <UploadIcon className="size-3" />
            Choose the file again to retry the upload.
          </p>
        ) : null}
      </div>

      {statusAvailable && record.documentId && record.status !== 'failed' ? (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void handleRefresh()
          }}
          loading={refreshing}
          aria-label={`Refresh status for ${record.fileName}`}
          title="Refresh status"
          className="shrink-0 px-2 text-muted"
        >
          <RefreshIcon className="size-3.5" />
        </Button>
      ) : null}
    </li>
  )
}
