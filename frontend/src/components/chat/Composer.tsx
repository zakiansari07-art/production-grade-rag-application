import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'
import { cn } from '../../lib/cn'
import { SendIcon, StopIcon } from '../ui/icons'

interface ComposerProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onCancel: () => void
  isPending: boolean
  textareaRef?: RefObject<HTMLTextAreaElement | null>
}

export function Composer({
  value,
  onChange,
  onSubmit,
  onCancel,
  isPending,
  textareaRef,
}: ComposerProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null)
  const ref = textareaRef ?? internalRef

  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.style.height = 'auto'
    element.style.height = `${Math.min(element.scrollHeight, 200)}px`
  }, [value, ref])

  const canSend = value.trim() !== '' && !isPending

  const submit = (): void => {
    if (canSend) onSubmit()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (event.key !== 'Enter' || event.shiftKey) return
    if (event.nativeEvent.isComposing) return
    event.preventDefault()
    submit()
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className={cn(
        'rounded-2xl border border-line bg-panel p-2 shadow-[0_8px_30px_-18px_rgba(28,25,23,0.35)]',
        'focus-within:border-stone-300 focus-within:ring-2 focus-within:ring-accent/10',
      )}
    >
      <label htmlFor="chat-composer" className="sr-only">
        Ask a question
      </label>
      <textarea
        id="chat-composer"
        ref={ref}
        rows={1}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask a question about your documents…"
        className="max-h-[200px] min-h-[44px] w-full resize-none bg-transparent px-2.5 py-2 text-sm leading-6 text-ink outline-none placeholder:text-stone-500"
        aria-label="Ask a question"
      />

      <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
        <p className="pl-1.5 text-[10px] text-stone-500">
          <kbd className="font-sans font-medium text-stone-500">Enter</kbd> to send ·{' '}
          <kbd className="font-sans font-medium text-stone-500">Shift</kbd> +{' '}
          <kbd className="font-sans font-medium text-stone-500">Enter</kbd> for a new line
        </p>

        <div className="flex items-center gap-1.5">
          {isPending ? (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted transition hover:bg-stone-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <StopIcon className="size-3" />
              Stop
            </button>
          ) : null}
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send question"
            className={cn(
              'inline-flex size-9 items-center justify-center rounded-xl transition',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-panel',
              canSend
                ? 'bg-accent text-white hover:bg-accent-strong'
                : 'cursor-not-allowed bg-stone-100 text-stone-500',
            )}
          >
            <SendIcon className="size-4" />
          </button>
        </div>
      </div>
    </form>
  )
}
