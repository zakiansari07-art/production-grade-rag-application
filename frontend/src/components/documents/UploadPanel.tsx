import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { config } from '../../config'
import { cn } from '../../lib/cn'
import { acceptAttribute } from '../../lib/files'
import { SUPPORTED_EXTENSIONS } from '../../lib/constants'
import { Button } from '../ui/Button'
import { UploadIcon } from '../ui/icons'

interface UploadPanelProps {
  onUpload: (file: File) => Promise<boolean>
  isUploading: boolean
}

export function UploadPanel({ onUpload, isUploading }: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)

  const handleFiles = async (files: FileList | null): Promise<void> => {
    const file = files?.[0]
    if (!file) return
    await onUpload(file)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    void handleFiles(event.target.files)
    // Allow re-selecting the same file after a failure.
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault()
    setDragging(false)
    if (isUploading) return
    void handleFiles(event.dataTransfer.files)
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        if (!isUploading) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'relative flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center transition-colors',
        dragging ? 'border-accent bg-accent-soft/60' : 'border-stone-300 bg-panel',
        isUploading ? 'opacity-70' : undefined,
      )}
    >
      <span className="inline-flex size-10 items-center justify-center rounded-xl bg-stone-100 text-stone-500">
        <UploadIcon className="size-4.5" />
      </span>
      <p className="text-sm font-medium text-ink">
        {isUploading ? 'Uploading…' : 'Drop a document here'}
      </p>
      <p className="max-w-sm text-xs leading-5 text-muted">
        {SUPPORTED_EXTENSIONS.map((extension) => extension.toUpperCase()).join(', ')} · up to{' '}
        {config.maxUploadMb} MB per file
      </p>

      <Button
        variant="secondary"
        size="sm"
        className="mt-1"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
      >
        Choose file
      </Button>

      <input
        ref={inputRef}
        type="file"
        accept={acceptAttribute()}
        className="sr-only"
        onChange={handleChange}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  )
}
