import { useState } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { getLastEmail } from '../../auth/sessionManager'
import { cn } from '../../lib/cn'
import type { AlertTone } from '../ui/Alert'
import { Alert } from '../ui/Alert'
import { BookIcon, GlobeIcon, ShieldAlertIcon, SparklesIcon } from '../ui/icons'
import { SignInForm } from './SignInForm'
import { SignUpForm } from './SignUpForm'
import { ResetPasswordForm } from './ResetPasswordForm'
import { VerifyForm } from './VerifyForm'

type Mode = 'signin' | 'signup' | 'forgot'

interface Banner {
  tone: AlertTone
  title?: string
  message: string
}

const modeCopy: Record<Mode, { title: string; subtitle: string }> = {
  signin: {
    title: 'Welcome back',
    subtitle: 'Sign in to search your private document library.',
  },
  signup: {
    title: 'Create your workspace',
    subtitle: 'Upload documents, ask questions, and get cited answers.',
  },
  forgot: {
    title: 'Reset your password',
    subtitle: 'We will email you a code to choose a new password.',
  },
}

export function AuthScreen() {
  const { notice, clearNotice } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null)
  const [signInEmail, setSignInEmail] = useState(() => getLastEmail() ?? '')
  const [banner, setBanner] = useState<Banner | null>(null)

  const goToSignIn = (email: string, message?: string): void => {
    setVerificationEmail(null)
    setSignInEmail(email)
    setMode('signin')
    setBanner(
      message
        ? {
            tone: 'success',
            message,
          }
        : null,
    )
  }

  const changeMode = (next: Mode): void => {
    setMode(next)
    setBanner(null)
  }

  const copy = modeCopy[mode]

  return (
    <div
      id="main-content"
      className="auth-canvas flex min-h-screen items-center justify-center px-4 py-10 sm:px-6"
    >
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-line bg-panel shadow-[0_24px_80px_-32px_rgba(28,25,23,0.25)] lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-stone-900 p-10 text-stone-100 lg:flex">
          <div className="auth-panel-glow" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <BookIcon className="size-5" />
              </span>
              <span className="text-sm font-medium tracking-wide text-stone-200">RAG Workspace</span>
            </div>

            <h1 className="mt-14 max-w-sm text-3xl font-medium leading-tight tracking-tight text-white">
              A calmer way to search your documents.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-stone-300">
              Ask a question in plain language. Get an answer grounded in your library, with the
              sources attached.
            </p>

            <ul className="mt-10 space-y-4 text-sm text-stone-300">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
                  <SparklesIcon className="size-3.5" />
                </span>
                <span>
                  <span className="block font-medium text-stone-100">Grounded answers</span>
                  Every response is tied to retrieved document chunks.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
                  <GlobeIcon className="size-3.5" />
                </span>
                <span>
                  <span className="block font-medium text-stone-100">Web fallback</span>
                  When the library is thin, the answer can reach the web.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
                  <ShieldAlertIcon className="size-3.5" />
                </span>
                <span>
                  <span className="block font-medium text-stone-100">Private by default</span>
                  Cognito identity and AWS-hosted data stay in your account.
                </span>
              </li>
            </ul>
          </div>

          <p className="relative mt-12 text-[11px] leading-5 text-stone-500">
            Amazon API Gateway · AWS Lambda · Cognito · RDS pgvector
          </p>
        </aside>

        <section className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-accent text-white">
              <BookIcon className="size-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight">RAG Workspace</span>
          </div>

          {!verificationEmail ? (
            <div className="mb-7 flex rounded-lg border border-line bg-stone-50 p-1">
              <button
                type="button"
                onClick={() => changeMode('signin')}
                className={cn(
                  'flex-1 rounded-md px-3 py-2 text-xs font-medium transition',
                  mode === 'signin'
                    ? 'bg-panel text-ink shadow-sm'
                    : 'text-muted hover:text-ink',
                )}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => changeMode('signup')}
                className={cn(
                  'flex-1 rounded-md px-3 py-2 text-xs font-medium transition',
                  mode === 'signup'
                    ? 'bg-panel text-ink shadow-sm'
                    : 'text-muted hover:text-ink',
                )}
              >
                Create account
              </button>
            </div>
          ) : null}

          <div className="mb-6 space-y-1">
            <h2 className="text-2xl font-medium tracking-tight text-ink">
              {verificationEmail ? 'Verify your email' : copy.title}
            </h2>
            <p className="text-sm leading-6 text-muted">
              {verificationEmail
                ? 'One more step to activate your account.'
                : copy.subtitle}
            </p>
          </div>

          <div className="space-y-4">
            {notice ? (
              <Alert tone="warning" title="Session expired" onDismiss={clearNotice}>
                {notice}
              </Alert>
            ) : null}

            {banner ? (
              <Alert tone={banner.tone} title={banner.title} onDismiss={() => setBanner(null)}>
                {banner.message}
              </Alert>
            ) : null}

            {verificationEmail ? (
              <VerifyForm
                email={verificationEmail}
                onBack={() => goToSignIn(verificationEmail)}
                onVerified={(message) => goToSignIn(verificationEmail, message)}
              />
            ) : mode === 'signin' ? (
              <>
                <SignInForm
                  defaultEmail={signInEmail}
                  onNeedsVerification={(email) => {
                    setVerificationEmail(email)
                    setBanner(null)
                  }}
                />
                <div className="flex items-center justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => changeMode('forgot')}
                    className="rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                  >
                    Forgot password?
                  </button>
                </div>
              </>
            ) : mode === 'signup' ? (
              <SignUpForm
                onRegistered={(email, message) => {
                  setVerificationEmail(email)
                  setBanner({ tone: 'info', message })
                }}
              />
            ) : (
              <ResetPasswordForm
                onBack={() => changeMode('signin')}
                onDone={(message, email) => goToSignIn(email, message)}
              />
            )}
          </div>

          <p className="mt-10 text-center text-[11px] leading-5 text-stone-500">
            Protected by Amazon Cognito · Documents remain in your AWS account
          </p>
        </section>
      </div>
    </div>
  )
}
