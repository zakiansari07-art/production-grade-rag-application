import { BrandMark } from './BrandMark'
import { Spinner } from '../ui/Spinner'

export function LoadingScreen({ label = 'Restoring your workspace…' }: { label?: string }) {
  return (
    <div className="auth-canvas flex min-h-screen items-center justify-center px-4">
      <div className="flex flex-col items-center gap-4 text-center">
        <BrandMark className="size-11" />
        <div className="flex items-center gap-2 text-sm text-muted">
          <Spinner className="size-4 text-accent" />
          {label}
        </div>
      </div>
    </div>
  )
}
