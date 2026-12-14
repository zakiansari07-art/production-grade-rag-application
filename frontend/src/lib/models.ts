export const MODEL_OPTIONS = [
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-1.5-pro',
  'gemini-2.5-flash-preview-04-17',
] as const

export type ModelName = (typeof MODEL_OPTIONS)[number]

export const DEFAULT_MODEL: ModelName = 'gemini-2.0-flash'

export const MODEL_LABELS: Record<ModelName, string> = {
  'gemini-2.0-flash': 'Gemini 2.0 Flash',
  'gemini-2.0-flash-lite': 'Gemini 2.0 Flash Lite',
  'gemini-1.5-pro': 'Gemini 1.5 Pro',
  'gemini-2.5-flash-preview-04-17': 'Gemini 2.5 Flash Preview',
}

export function isModelName(value: unknown): value is ModelName {
  return typeof value === 'string' && (MODEL_OPTIONS as readonly string[]).includes(value)
}

export function resolveModel(value: unknown): ModelName {
  return isModelName(value) ? value : DEFAULT_MODEL
}
