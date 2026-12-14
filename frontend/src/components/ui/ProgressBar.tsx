import { cn } from '../../lib/cn'

interface ProgressBarProps {
  value?: number
  label?: string
  className?: string
}

export function ProgressBar({ value, label, className }: ProgressBarProps) {
  const determinate = typeof value === 'number' && Number.isFinite(value)
  const clamped = determinate ? Math.max(0, Math.min(100, value)) : 0

  return (
    <div
      role="progressbar"
      aria-label={label ?? 'Progress'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={determinate ? Math.round(clamped) : undefined}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-stone-100', className)}
    >
      {determinate ? (
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${clamped}%` }}
        />
      ) : (
        <div className="progress-indeterminate h-full w-1/3 rounded-full bg-accent/60" />
      )}
    </div>
  )
}
