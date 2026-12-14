import { cn } from '../../lib/cn'
import { BookIcon } from '../ui/icons'

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-sm',
        className,
      )}
      aria-hidden="true"
    >
      <BookIcon className="size-4.5" />
    </span>
  )
}
