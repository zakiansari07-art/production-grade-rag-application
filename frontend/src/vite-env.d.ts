/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_AUTH_ENDPOINT?: string
  readonly VITE_QUERY_ENDPOINT?: string
  readonly VITE_UPLOAD_ENDPOINT?: string
  readonly VITE_DOCUMENT_STATUS_URL?: string
  readonly VITE_COGNITO_USER_POOL_ID?: string
  readonly VITE_COGNITO_CLIENT_ID?: string
  readonly VITE_DEFAULT_MODEL?: string
  readonly VITE_ENABLE_EVALUATION_DEFAULT?: string
  readonly VITE_MAX_UPLOAD_MB?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
