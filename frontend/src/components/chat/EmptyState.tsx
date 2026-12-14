import { STARTER_PROMPTS } from '../../lib/constants'
import { cn } from '../../lib/cn'
import type { ModelName } from '../../lib/models'
import { MODEL_LABELS } from '../../lib/models'
import { Badge } from '../ui/Badge'
import { BookIcon, GlobeIcon, SearchIcon, SparklesIcon } from '../ui/icons'

interface EmptyStateProps {
  model: ModelName
  onSelectPrompt: (prompt: string, web: boolean) => void
}

export function EmptyState({ model, onSelectPrompt }: EmptyStateProps) {
  return (
    <div className="mx-auto w-full max-w-2xl py-6 text-center sm:py-10">
      <span className="mx-auto inline-flex size-12 items-center justify-center rounded-2xl bg-panel text-accent shadow-sm ring-1 ring-line">
        <SearchIcon className="size-5" />
      </span>
      <h2 className="mt-5 text-xl font-medium tracking-tight text-ink sm:text-2xl">
        Ask your documents anything
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
        Answers are grounded in your uploaded files, with sources attached. When the library does not
        cover a question, web search can fill the gap.
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Badge tone="accent" icon={<SparklesIcon className="size-3" />}>
          {MODEL_LABELS[model]}
        </Badge>
        <Badge tone="outline" icon={<BookIcon className="size-3" />}>
          Cited sources
        </Badge>
        <Badge tone="outline" icon={<GlobeIcon className="size-3" />}>
          Web fallback
        </Badge>
      </div>

      <div className="mt-8 grid gap-2 text-left sm:grid-cols-3">
        {STARTER_PROMPTS.map((starter) => (
          <button
            key={starter.title}
            type="button"
            onClick={() => onSelectPrompt(starter.prompt, starter.web)}
            className={cn(
              'group flex h-full flex-col rounded-xl border border-line bg-panel p-3.5 text-left transition',
              'hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-sm',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
            )}
          >
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink">
              {starter.web ? <GlobeIcon className="size-3.5 text-accent" /> : <BookIcon className="size-3.5 text-stone-500" />}
              {starter.title}
            </span>
            <span className="mt-1.5 line-clamp-3 text-[11px] leading-5 text-muted">
              {starter.prompt}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
