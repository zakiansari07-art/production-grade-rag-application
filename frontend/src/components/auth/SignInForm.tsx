import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { describeError, isUnconfirmedUserError } from '../../lib/errors'
import { isValidEmail } from '../../lib/validation'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'
import { PasswordField, TextField } from '../ui/TextField'

interface SignInFormProps {
  defaultEmail?: string
  onNeedsVerification: (email: string) => void
}

export function SignInForm({ defaultEmail = '', onNeedsVerification }: SignInFormProps) {
  const { signIn } = useAuth()
  const [email, setEmail] = useState(defaultEmail)
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ReturnType<typeof describeError> | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (defaultEmail !== '') setEmail(defaultEmail)
  }, [defaultEmail])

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
    if (password === '') {
      setError({
        title: 'Password required',
        message: 'Enter your password.',
        tone: 'warning',
        canRetry: true,
        technical: null,
      })
      return
    }

    setLoading(true)
    try {
      await signIn(email.trim(), password)
    } catch (caught) {
      if (isUnconfirmedUserError(caught)) {
        onNeedsVerification(email.trim())
        return
      }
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

      <PasswordField
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        disabled={loading}
        required
      />

      <Button type="submit" className="w-full" loading={loading}>
        Sign in
      </Button>
    </form>
  )
}
