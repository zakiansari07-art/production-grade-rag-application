import { configIssues } from '../../config'
import { AlertTriangleIcon } from '../ui/icons'

export function ConfigErrorScreen() {
  return (
    <div className="auth-canvas flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-panel p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <AlertTriangleIcon className="size-5" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Configuration required</h1>
            <p className="text-sm text-muted">The frontend cannot start without an API endpoint.</p>
          </div>
        </div>

        <ul className="mt-6 space-y-2">
          {configIssues.map((issue) => (
            <li key={issue} className="flex gap-2 text-sm leading-6 text-ink">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-amber-500" />
              {issue}
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-lg border border-line bg-stone-50 p-4">
          <p className="text-xs font-medium text-ink">Create frontend/.env.local</p>
          <pre className="mt-2 overflow-x-auto text-[11px] leading-5 text-stone-700">
{`VITE_API_BASE_URL=https://your-api-id.execute-api.us-east-1.amazonaws.com/dev
VITE_AUTH_ENDPOINT=/auth
VITE_QUERY_ENDPOINT=/query
VITE_UPLOAD_ENDPOINT=/upload`}
          </pre>
        </div>

        <p className="mt-4 text-xs leading-5 text-muted">
          After updating the environment, restart the dev server. For container builds, pass the
          values as <code className="rounded bg-stone-100 px-1">--build-arg</code> arguments.
        </p>
      </div>
    </div>
  )
}
