import { cn } from '../../lib/cn'
import type { AuthUser } from '../../types/auth'
import { Button } from '../ui/Button'
import { BookIcon, LogOutIcon, MessageIcon, UserIcon } from '../ui/icons'
import { BrandMark } from './BrandMark'

export type AppView = 'chat' | 'documents'

interface AppHeaderProps {
  view: AppView
  onViewChange: (view: AppView) => void
  user: AuthUser
  onSignOut: () => void
}

const tabs: Array<{ id: AppView; label: string; icon: typeof MessageIcon }> = [
  { id: 'chat', label: 'Chat', icon: MessageIcon },
  { id: 'documents', label: 'Documents', icon: BookIcon },
]

function NavTabs({
  view,
  onViewChange,
  className,
}: {
  view: AppView
  onViewChange: (view: AppView) => void
  className?: string
}) {
  return (
    <nav aria-label="Workspace sections" className={cn('flex items-center gap-1', className)}>
      {tabs.map((tab) => {
        const Icon = tab.icon
        const active = view === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onViewChange(tab.id)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
              active
                ? 'bg-panel text-ink shadow-sm ring-1 ring-line'
                : 'text-muted hover:bg-stone-100/70 hover:text-ink',
            )}
          >
            <Icon className="size-4" />
            {tab.label}
          </button>
        )
      })}
    </nav>
  )
}

export function AppHeader({ view, onViewChange, user, onSignOut }: AppHeaderProps) {
  const email = user.email ?? user.name ?? 'Signed in'

  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <BrandMark />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-ink">RAG Workspace</p>
            <p className="hidden text-[11px] leading-3 text-muted sm:block">Private knowledge assistant</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <NavTabs view={view} onViewChange={onViewChange} className="hidden sm:flex" />

          <div className="hidden h-6 w-px bg-line sm:block" />

          <div className="hidden min-w-0 items-center gap-2 rounded-lg border border-line bg-panel px-2.5 py-1.5 md:flex">
            <UserIcon className="size-3.5 shrink-0 text-stone-500" />
            <span className="max-w-[11rem] truncate text-xs text-muted" title={email}>
              {email}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            leftIcon={<LogOutIcon className="size-4" />}
            className="text-muted"
          >
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>

      <div className="border-t border-line/70 px-4 py-2 sm:hidden">
        <NavTabs view={view} onViewChange={onViewChange} className="w-full justify-center" />
      </div>
    </header>
  )
}
