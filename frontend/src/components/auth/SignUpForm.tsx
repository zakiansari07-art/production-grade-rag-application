import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { describeError } from '../../lib/errors'
import { cn } from '../../lib/cn'
import { isValidEmail, passwordRequirements } from '../../lib/validation'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { CheckIcon } from '../ui/icons'
import { PasswordField, TextField } from '../ui/TextField'

interface SignUpFormProps {
  onRegistered: (email: string, message: string) => void
}

export function SignUpForm({ onRegistered }: SignUpFormProps) {
  const { signUp } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<ReturnType<typeof describeError> | null>(null)
  const [loading, setLoading] = useState(false)

  const requirements = passwordRequirements(password)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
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
    if (!requirements.every((requirement) => requirement.met)) {
      setError({
        title: 'Password is too weak',
        message: 'Meet all password requirements before continuing.',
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
      await signUp(email.trim(), password, name)
      onRegistered(
        email.trim(),
        'Account created. Enter the verification code from your email to activate it.',
      )
    } catch (caught) {
      setError(describeError(caught))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5" noValidate>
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

      <TextField
        label="Name (optional)"
        autoComplete="name"
        placeholder="Your name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        disabled={loading}
      />

      <div className="space-y-2">
        <PasswordField
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={loading}
          required
        />
        <ul className="grid gap-1 sm:grid-cols-2" aria-label="Password requirements">
          {requirements.map((requirement) => (
            <li
              key={requirement.label}
              className={cn(
                'flex items-center gap-1.5 text-[11px]',
                requirement.met ? 'text-emerald-700' : 'text-muted',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-3.5 items-center justify-center rounded-full border',
                  requirement.met
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-stone-200 bg-stone-50',
                )}
              >
                {requirement.met ? <CheckIcon className="size-2.5" /> : null}
              </span>
              {requirement.label}
            </li>
          ))}
        </ul>
      </div>

      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Repeat your password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        disabled={loading}
        required
      />

      <Button type="submit" className="w-full" loading={loading}>
        Create account
      </Button>
      <p className="text-center text-[11px] leading-5 text-muted">
        By creating an account you agree to use this workspace responsibly.
      </p>
    </form>
  )
}
