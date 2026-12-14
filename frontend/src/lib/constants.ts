export const SESSION_STORAGE_KEY = 'rag.session.v1'
export const LAST_EMAIL_KEY = 'rag.last-email.v1'

export function documentsStorageKey(userSub: string): string {
  return `rag.documents.v1.${userSub}`
}

export function preferencesStorageKey(userSub: string): string {
  return `rag.preferences.v1.${userSub}`
}

export const STARTER_PROMPTS = [
  {
    title: 'Summarize my documents',
    prompt: 'Summarize the key points across my uploaded documents.',
    web: false,
  },
  {
    title: 'Find risks and gaps',
    prompt: 'What are the most important risks, gaps, or open questions in my documents?',
    web: false,
  },
  {
    title: 'Look beyond the library',
    prompt: 'Search the web for the latest information related to my question: ',
    web: true,
  },
] as const

export const SUPPORTED_EXTENSIONS = ['pdf', 'txt', 'csv', 'md', 'json'] as const
export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number]

export const MIME_BY_EXTENSION: Record<SupportedExtension, string> = {
  pdf: 'application/pdf',
  txt: 'text/plain',
  csv: 'text/csv',
  md: 'text/markdown',
  json: 'application/json',
}
