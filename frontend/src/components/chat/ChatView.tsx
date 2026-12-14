import { useCallback, useEffect, useRef, useState } from 'react'
import { useChat } from '../../hooks/useChat'
import type { AuthUser } from '../../types/auth'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { SparklesIcon } from '../ui/icons'
import { ChatSettings } from './ChatSettings'
import { Composer } from './Composer'
import { EmptyState } from './EmptyState'
import { MessageItem } from './MessageItem'

function isUsableMcpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export function ChatView({ user }: { user: AuthUser }) {
  const chat = useChat(user.sub)
  const [draft, setDraft] = useState('')
  const [composerError, setComposerError] = useState<string | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const { messages, isPending, settings, updateSettings, send, retryLast, cancel, clear } = chat
  const lastMessage = messages[messages.length - 1]

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages.length, isPending, lastMessage?.status])

  const handleSend = useCallback(async (): Promise<void> => {
    const query = draft.trim()
    if (query === '' || isPending) return

    if (settings.webSearch) {
      if (settings.mcpServerUrl.trim() === '') {
        setComposerError('Add an MCP server URL, or turn off web search in Answer settings.')
        return
      }
      if (!isUsableMcpUrl(settings.mcpServerUrl.trim())) {
        setComposerError('The MCP server URL must be a valid http(s) URL.')
        return
      }
    }

    setComposerError(null)
    setDraft('')
    await send(query)
  }, [draft, isPending, send, settings.mcpServerUrl, settings.webSearch])

  const handlePrompt = (prompt: string, web: boolean): void => {
    setDraft(prompt)
    setComposerError(null)
    if (web) updateSettings({ webSearch: true })
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }

  const handleNewChat = (): void => {
    clear()
    setDraft('')
    setComposerError(null)
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }

  const lastIndex = messages.length - 1

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 sm:px-6">
      <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-medium tracking-tight text-ink sm:text-2xl">Knowledge chat</h1>
          <p className="text-sm leading-6 text-muted">
            Ask questions across your document library. Every answer carries its sources.
          </p>
        </div>
        {messages.length > 0 ? (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleNewChat}
            leftIcon={<SparklesIcon className="size-3.5" />}
            className="self-start sm:self-auto"
          >
            New chat
          </Button>
        ) : null}
      </div>

      <div className="mt-4">
        <ChatSettings settings={settings} onChange={updateSettings} />
      </div>

      <div className="flex-1 py-6">
        {messages.length === 0 ? (
          <div className="flex min-h-[38vh] flex-col justify-center">
            <EmptyState model={settings.model} onSelectPrompt={handlePrompt} />
          </div>
        ) : (
          <div className="space-y-6">
            {messages.map((message, index) => (
              <MessageItem
                key={message.id}
                message={message}
                isLast={index === lastIndex}
                onRetry={() => {
                  void retryLast()
                }}
                onCancel={cancel}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-auto bg-gradient-to-t from-canvas via-canvas to-transparent px-4 pb-4 pt-4 sm:-mx-6 sm:px-6">
        <div className="mx-auto w-full max-w-3xl space-y-2">
          {composerError ? (
            <Alert
              tone="warning"
              title="Check answer settings"
              onDismiss={() => setComposerError(null)}
            >
              {composerError}
            </Alert>
          ) : null}

          <Composer
            value={draft}
            onChange={(value) => {
              setDraft(value)
              if (composerError) setComposerError(null)
            }}
            onSubmit={() => {
              void handleSend()
            }}
            onCancel={cancel}
            isPending={isPending}
            textareaRef={textareaRef}
          />
          <p className="text-center text-[10px] leading-4 text-stone-500">
            Answers can be wrong. Check the cited sources before acting on them.
          </p>
        </div>
      </div>
    </div>
  )
}
