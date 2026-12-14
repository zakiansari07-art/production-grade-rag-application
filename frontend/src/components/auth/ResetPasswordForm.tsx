import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { describeError } from '../../lib/errors'
import { isValidEmail, isValidPassword } from '../../lib/validation'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { ArrowLeftIcon } from '../ui/icons'
import { PasswordField, TextField } from '../ui/TextField'

interface ResetPasswordFormProps {
  onDone: (message: string, email: string) => void
  onBack: () => void
}

export function ResetPasswordForm({ onDone, onBack }: ResetPasswordFormProps) {
  const { forgotPassword, confirmReset } = useAuth()
  const [step, setStep] = useState<'request' | 'confirm'>('request')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<ReturnType<typeof describeError> | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const requestCode = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setError(null)
    if (!isValidEmail(email)) {
      setError({
        title: 'Check your email',
        message: 'Enter a valid email address.',
        tone: 'warning',
        canRetry: true,
        technical: null,
      })
      return
    }

    setLoading(true)
    try {
      const message = await forgotPassword(email.trim())
      setInfo(message)
      setStep('confirm')
    } catch (caught) {
      setError(describeError(caught))
    } finally {
      setLoading(false)
    }
  }

  const confirm = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setError(null)

    if (code.trim() === '') {
      setError({
        title: 'Code required',
        message: 'Enter the reset code from your email.',
        tone: 'warning',
        canRetry: true,
        technical: null,
      })
      return
    }
    if (!isValidPassword(password)) {
      setError({
        title: 'Password is too weak',
        message: 'Use at least 8 characters with upper and lower case letters, a number, and a symbol.',
        tone: 'warning',
        canRetry: true,
        technical: null,
      })
      return
    }
    if (password !== confirmPassword) {
      setError({
        title: 'Passwords do not match',
        message: 'Re-enter the same password in both fields.',
        tone: 'warning',
        canRetry: true,
        technical: null,
      })
      return
    }

    setLoading(true)
    try {
      const message = await confirmReset(email.trim(), code, password)
      onDone(message, email.trim())
    } catch (caught) {
      setError(describeError(caught))
    } finally {
      setLoading(false)
    }
  }

  if (step === 'request') {
    return (
      <form onSubmit={(event) => void requestCode(event)} className="space-y-5" noValidate>
        <p className="text-sm leading-6 text-muted">
          Enter your account email and we will send a reset code.
        </p>

        {error ? (
          <Alert tone={error.tone} title={error.title}>
            {error.message}
          </Alert>
        ) : null}

        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={loading}
          required
        />

        <Button type="submit" className="w-full" loading={loading}>
          Send reset code
        </Button>

        <button
          type="button"
          onClick={onBack}
          className="mx-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <ArrowLeftIcon className="size-3.5" />
          Back to sign in
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={(event) => void confirm(event)} className="space-y-5" noValidate>
      <p className="text-sm leading-6 text-muted">
        Enter the code sent to <span className="font-medium text-ink">{email}</span> and choose a new
        password.
      </p>

      {info ? <Alert tone="info">{info}</Alert> : null}
      {error ? (
        <Alert tone={error.tone} title={error.title}>
          {error.message}
        </Alert>
      ) : null}

      <TextField
        label="Reset code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="123456"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        disabled={loading}
        required
      />

      <PasswordField
        label="New password"
        autoComplete="new-password"
        placeholder="Create a new password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        disabled={loading}
        required
      />

      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Repeat the new password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        disabled={loading}
        required
      />

      <Button type="submit" className="w-full" loading={loading}>
        Reset password
      </Button>

      <button
        type="button"
        onClick={() => {
          setStep('request')
          setError(null)
          setInfo(null)
        }}
        className="mx-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <ArrowLeftIcon className="size-3.5" />
        Use a different email
      </button>
    </form>
  )
}
