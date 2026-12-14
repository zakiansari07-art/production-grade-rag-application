import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import { AuthScreen } from './components/auth/AuthScreen'
import { ChatView } from './components/chat/ChatView'
import { DocumentsView } from './components/documents/DocumentsView'
import { AppHeader, type AppView } from './components/layout/AppHeader'
import { AppShell } from './components/layout/AppShell'
import { ConfigErrorScreen } from './components/layout/ConfigErrorScreen'
import { LoadingScreen } from './components/layout/LoadingScreen'
import { configIssues } from './config'

function readViewFromHash(): AppView | null {
  const value = window.location.hash.replace(/^#\/?/, '')
  if (value === 'documents') return 'documents'
  if (value === 'chat') return 'chat'
  return null
}

function viewHash(view: AppView): string {
  return view === 'documents' ? '#documents' : '#chat'
}

function Workspace() {
  const { status, session, signOut } = useAuth()
  const [view, setView] = useState<AppView>(() => readViewFromHash() ?? 'chat')

  useEffect(() => {
    const onHashChange = (): void => {
      const next = readViewFromHash()
      if (next) setView(next)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const changeView = (next: AppView): void => {
    setView(next)
    if (window.location.hash !== viewHash(next)) {
      window.history.replaceState(null, '', viewHash(next))
    }
  }

  if (status === 'loading') {
    return <LoadingScreen />
  }

  if (status === 'signed_out' || !session) {
    return <AuthScreen />
  }

  return (
    <AppShell>
      <AppHeader
        view={view}
        onViewChange={changeView}
        user={session.user}
        onSignOut={signOut}
      />
      <main id="main-content" className="flex flex-1 flex-col">
        <section
          className={view === 'chat' ? 'flex flex-1 flex-col' : 'hidden'}
          aria-hidden={view !== 'chat'}
        >
          <ChatView user={session.user} />
        </section>
        <section
          className={view === 'documents' ? 'flex flex-1 flex-col' : 'hidden'}
          aria-hidden={view !== 'documents'}
        >
          <DocumentsView user={session.user} />
        </section>
      </main>
    </AppShell>
  )
}

export function App() {
  if (configIssues.length > 0) {
    return <ConfigErrorScreen />
  }

  return (
    <AuthProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-panel focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-md"
      >
        Skip to content
      </a>
      <Workspace />
    </AuthProvider>
  )
}
