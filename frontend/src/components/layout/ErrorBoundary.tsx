import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '../ui/Button'
import { AlertTriangleIcon } from '../ui/icons'

interface ErrorBoundaryState {
  hasError: boolean
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack)
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-line bg-panel p-6 text-center shadow-sm">
          <span className="mx-auto inline-flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertTriangleIcon className="size-5" />
          </span>
          <h1 className="mt-4 text-lg font-semibold tracking-tight">Something went wrong</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            The workspace hit an unexpected UI error. Reloading usually fixes it.
          </p>
          <Button
            className="mt-5 w-full"
            onClick={() => {
              window.location.reload()
            }}
          >
            Reload workspace
          </Button>
        </div>
      </div>
    )
  }
}
