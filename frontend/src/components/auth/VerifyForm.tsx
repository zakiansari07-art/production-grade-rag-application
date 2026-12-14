import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { describeError } from '../../lib/errors'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { ArrowLeftIcon } from '../ui/icons'
import { TextField } from '../ui/TextField'

interface VerifyFormProps {
  email: string
  onVerified: (message: string) => void
  onBack: () => void
}

export function VerifyForm({ email, onVerified, onBack }: VerifyFormProps) {
  const { verify } = useAuth()
  const [code, setCode] = useState('')
  const [error, setError] = useState<ReturnType<typeof describeError> | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setError(null)
    if (code.trim() === '') {
      setError({
        title: 'Code required',
        message: 'Enter the verification code from your email.',
        tone: 'warning',
        canRetry: true,
        technical: null,
      })
      return
    }

    setLoading(true)
    try {
      const message = await verify(email, code)
      onVerified(message)
    } catch (caught) {
      setError(describeError(caught))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5" noValidate>
      <div className="space-y-1">
        <p className="text-sm text-muted">
          Enter the verification code sent to <span className="font-medium text-ink">{email}</span>.
        </p>
      </div>

      {error ? (
        <Alert tone={error.tone} title={error.title}>
          {error.message}
        </Alert>
      ) : null}

      <TextField
        label="Verification code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="123456"
        value={code}
        onChange={(event) => setCode(event.target.value)}
        disabled={loading}
        required
      />

      <Button type="submit" className="w-full" loading={loading}>
        Verify email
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
