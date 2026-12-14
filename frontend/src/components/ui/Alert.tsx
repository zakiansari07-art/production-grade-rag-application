import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { AlertTriangleIcon, CheckIcon, InfoIcon, XIcon } from './icons'

export type AlertTone = 'info' | 'success' | 'warning' | 'error'

interface AlertProps {
  tone?: AlertTone
  title?: string
  children: ReactNode
  action?: ReactNode
  onDismiss?: () => void
  className?: string
}

const tones: Record<AlertTone, string> = {
  info: 'border-sky-200 bg-sky-50/80 text-sky-900',
  success: 'border-emerald-200 bg-emerald-50/80 text-emerald-900',
  warning: 'border-amber-200 bg-amber-50/80 text-amber-900',
  error: 'border-rose-200 bg-rose-50/80 text-rose-900',
}

const iconTones: Record<AlertTone, string> = {
  info: 'text-sky-600',
  success: 'text-emerald-600',
  warning: 'text-amber-600',
  error: 'text-rose-600',
}

function ToneIcon({ tone }: { tone: AlertTone }) {
  const className = cn('size-4 shrink-0', iconTones[tone])
  if (tone === 'success') return <CheckIcon className={className} />
  if (tone === 'info') return <InfoIcon className={className} />
  return <AlertTriangleIcon className={className} />
}

export function Alert({
  tone = 'info',
  title,
  children,
  action,
  onDismiss,
  className,
}: AlertProps) {
  const assertive = tone === 'error' || tone === 'warning'

  return (
    <div
      role={assertive ? 'alert' : 'status'}
      className={cn(
        'flex items-start gap-3 rounded-xl border px-3.5 py-3 text-sm',
        tones[tone],
        className,
      )}
    >
      <ToneIcon tone={tone} />
      <div className="min-w-0 flex-1 space-y-0.5">
        {title ? <p className="font-medium">{title}</p> : null}
        <div className="text-[13px] leading-5 opacity-90">{children}</div>
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          className="-mr-1 -mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-md opacity-60 transition hover:bg-black/5 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current/30"
          aria-label="Dismiss message"
        >
          <XIcon className="size-4" />
        </button>
      ) : null}
    </div>
  )
}
