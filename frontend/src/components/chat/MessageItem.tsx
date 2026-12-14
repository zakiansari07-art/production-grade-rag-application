import { describeError } from '../../lib/errors'
import { formatClock, formatDuration } from '../../lib/format'
import { MODEL_LABELS } from '../../lib/models'
import type { ChatMessage } from '../../hooks/useChat'
import { useElapsed } from '../../hooks/useElapsed'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { CopyButton } from '../ui/CopyButton'
import { Spinner } from '../ui/Spinner'
import { SparklesIcon, StopIcon } from '../ui/icons'
import { MarkdownContent } from './MarkdownContent'
import { SourcesPanel } from './SourcesPanel'

interface MessageItemProps {
  message: ChatMessage
  isLast: boolean
  onRetry: () => void
  onCancel: () => void
}

function AssistantAvatar() {
  return (
    <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-strong ring-1 ring-accent/10">
      <SparklesIcon className="size-3.5" />
    </span>
  )
}

function PendingAssistant({ message, onCancel }: { message: ChatMessage; onCancel: () => void }) {
  const elapsed = useElapsed(message.createdAt, true)
  const seconds = Math.floor(elapsed / 1000)
  const slow = seconds >= 8

  return (
    <div className="flex items-start gap-3" aria-live="polite">
      <AssistantAvatar />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-medium text-ink">Searching knowledge base...</span>
          <Spinner className="size-3.5 text-accent" />
        </div>
        <p className="mt-1 text-xs leading-5 text-muted">
          {slow
            ? 'Still working — a detailed answer can take a little longer.'
            : 'Retrieving relevant passages and composing a cited answer.'}
        </p>
        <div className="mt-2.5 flex items-center gap-2">
          <span className="text-[11px] tabular-nums text-stone-500">
            {seconds > 0 ? `${seconds}s` : 'Just a moment'}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            leftIcon={<StopIcon className="size-3" />}
            className="text-muted"
          >
            Stop
          </Button>
        </div>
      </div>
    </div>
  )
}

export function MessageItem({ message, isLast, onRetry, onCancel }: MessageItemProps) {
  if (message.role === 'user') {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-stone-900 px-4 py-2.5 text-[13.5px] leading-6 text-white shadow-sm">
          <p className="whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <span className="pr-1 text-[10px] text-stone-500">{formatClock(message.createdAt)}</span>
      </div>
    )
  }

  if (message.status === 'pending') {
    return <PendingAssistant message={message} onCancel={onCancel} />
  }

  if (message.status === 'error' || message.status === 'cancelled') {
    const presentation = describeError(message.error)
    return (
      <div className="flex items-start gap-3">
        <AssistantAvatar />
        <div className="min-w-0 flex-1 space-y-2">
          <Alert
            tone={presentation.tone}
            title={presentation.title}
            action={
              isLast && presentation.canRetry ? (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  Try again
                </Button>
              ) : null
            }
          >
            {presentation.message}
          </Alert>
          <div className="flex items-center gap-3 text-[10px] text-stone-500">
            <span>{formatClock(message.createdAt)}</span>
            {message.durationMs !== null ? <span>{formatDuration(message.durationMs)}</span> : null}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar />
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs font-medium text-ink">Assistant</span>
          {message.model ? (
            <span className="text-[10px] text-muted">{MODEL_LABELS[message.model]}</span>
          ) : null}
          <span className="text-[10px] text-stone-500">{formatClock(message.createdAt)}</span>
          {message.durationMs !== null ? (
            <span className="text-[10px] text-stone-500">{formatDuration(message.durationMs)}</span>
          ) : null}
          <span className="ml-auto">
            <CopyButton
              value={message.content}
              label="Copy"
              ariaLabel="Copy answer"
              className="h-7 px-2 text-[10px]"
            />
          </span>
        </div>

        {message.content.trim() !== '' ? (
          <MarkdownContent content={message.content} />
        ) : (
          <p className="text-sm text-muted">The service returned an empty answer.</p>
        )}

        {message.result ? <SourcesPanel result={message.result} /> : null}
      </div>
    </div>
  )
}
