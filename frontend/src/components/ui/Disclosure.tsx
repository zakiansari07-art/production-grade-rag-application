import { useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { ChevronDownIcon } from './icons'

interface DisclosureProps {
  summary: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
  contentClassName?: string
}

export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  className,
  contentClassName,
}: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className={cn('group', className)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDownIcon className="size-4 shrink-0 text-stone-500 transition-transform group-open:rotate-180" />
      </summary>
      <div className={cn('pt-2', contentClassName)}>{children}</div>
    </details>
  )
}
