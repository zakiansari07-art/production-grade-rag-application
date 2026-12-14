import { useCallback, useEffect, useRef, useState } from 'react'
import { submitQuery } from '../api/queryApi'
import { config } from '../config'
import { preferencesStorageKey } from '../lib/constants'
import { ApiError } from '../lib/errors'
import { isRecord } from '../lib/guards'
import { isModelName, resolveModel, type ModelName } from '../lib/models'
import { readJsonWithGuard, writeJson } from '../lib/storage'
import type { ChatPreferences } from '../types/auth'
import type { QueryResponse } from '../types/api'

export type ChatMessageStatus = 'pending' | 'complete' | 'error' | 'cancelled'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: number
  status: ChatMessageStatus
  query: string | null
  model: ModelName | null
  result: QueryResponse | null
  error: ApiError | null
  durationMs: number | null
}

function isChatPreferences(value: unknown): value is ChatPreferences {
  return (
    isRecord(value) &&
    isModelName(value.model) &&
    typeof value.evaluation === 'boolean' &&
    typeof value.webSearch === 'boolean' &&
    typeof value.mcpServerUrl === 'string'
  )
}

function defaultPreferences(): ChatPreferences {
  return {
    model: config.defaultModel,
    evaluation: config.evaluationDefault,
    webSearch: false,
    mcpServerUrl: '',
  }
}

function newMessageId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function buildRequest(query: string, userId: string, settings: ChatPreferences) {
  const mcpUrl = settings.webSearch ? settings.mcpServerUrl.trim() : ''
  return {
    query,
    user_id: userId,
    enable_evaluation: settings.evaluation,
    model_name: settings.model,
    web_search_with_mcp: settings.webSearch,
    mcp_server_url: mcpUrl === '' ? null : mcpUrl,
  }
}

export function useChat(userId: string) {
  const [settings, setSettings] = useState<ChatPreferences>(() => {
    const stored = readJsonWithGuard(preferencesStorageKey(userId), isChatPreferences)
    return stored ? { ...stored, model: resolveModel(stored.model) } : defaultPreferences()
  })
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const pendingRef = useRef(false)
  const controllerRef = useRef<AbortController | null>(null)
  const lastRequestRef = useRef<{ query: string; settings: ChatPreferences } | null>(null)
  const lastFailedIdRef = useRef<string | null>(null)

  useEffect(() => {
    writeJson(preferencesStorageKey(userId), settings)
  }, [userId, settings])

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
    }
  }, [])

  const updateMessage = useCallback(
    (id: string, updater: (message: ChatMessage) => ChatMessage) => {
      setMessages((current) => current.map((message) => (message.id === id ? updater(message) : message)))
    },
    [],
  )

  const execute = useCallback(
    async (
      query: string,
      requestSettings: ChatPreferences,
      options: { appendUser: boolean; replaceId?: string | null },
    ): Promise<void> => {
      if (pendingRef.current) return

      const trimmed = query.trim()
      if (trimmed === '') return

      pendingRef.current = true
      const assistantId = newMessageId()
      const startedAt = performance.now()
      const now = Date.now()

      setMessages((current) => {
        const base = options.replaceId
          ? current.filter((message) => message.id !== options.replaceId)
          : current
        const userMessage: ChatMessage[] = options.appendUser
          ? [
              {
                id: newMessageId(),
                role: 'user',
                content: trimmed,
                createdAt: now,
                status: 'complete',
                query: null,
                model: null,
                result: null,
                error: null,
                durationMs: null,
              },
            ]
          : []
        const assistantMessage: ChatMessage = {
          id: assistantId,
          role: 'assistant',
          content: '',
          createdAt: now,
          status: 'pending',
          query: trimmed,
          model: requestSettings.model,
          result: null,
          error: null,
          durationMs: null,
        }
        return [...base, ...userMessage, assistantMessage]
      })

      lastFailedIdRef.current = null
      lastRequestRef.current = { query: trimmed, settings: { ...requestSettings } }

      const controller = new AbortController()
      controllerRef.current = controller

      try {
        const response = await submitQuery(
          buildRequest(trimmed, userId, requestSettings),
          controller.signal,
        )
        const duration = performance.now() - startedAt
        updateMessage(assistantId, (message) => ({
          ...message,
          content: response.response,
          status: 'complete',
          result: response,
          durationMs: duration,
        }))
      } catch (error) {
        const cancelled = controller.signal.aborted
        const apiError = cancelled
          ? new ApiError('cancelled', 'The request was cancelled.')
          : error instanceof ApiError
            ? error
            : new ApiError('unknown', 'The request failed unexpectedly.', { cause: error })

        lastFailedIdRef.current = assistantId
        updateMessage(assistantId, (message) => ({
          ...message,
          status: cancelled ? 'cancelled' : 'error',
          error: apiError,
          durationMs: performance.now() - startedAt,
        }))
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null
        }
        pendingRef.current = false
      }
    },
    [updateMessage, userId],
  )

  const send = useCallback(
    async (query: string): Promise<void> => {
      await execute(query, settings, { appendUser: true })
    },
    [execute, settings],
  )

  const retryLast = useCallback(async (): Promise<void> => {
    const request = lastRequestRef.current
    const failedId = lastFailedIdRef.current
    if (!request || !failedId) return
    await execute(request.query, request.settings, {
      appendUser: false,
      replaceId: failedId,
    })
  }, [execute])

  const cancel = useCallback(() => {
    controllerRef.current?.abort()
  }, [])

  const clear = useCallback(() => {
    controllerRef.current?.abort()
    lastRequestRef.current = null
    lastFailedIdRef.current = null
    setMessages([])
  }, [])

  const updateSettings = useCallback((patch: Partial<ChatPreferences>) => {
    setSettings((current) => ({ ...current, ...patch }))
  }, [])

  const isPending = messages.some((message) => message.status === 'pending')

  return {
    messages,
    settings,
    updateSettings,
    send,
    retryLast,
    cancel,
    clear,
    isPending,
  }
}
