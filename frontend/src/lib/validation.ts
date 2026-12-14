const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim())
}

export interface PasswordRequirement {
  label: string
  met: boolean
}

export function passwordRequirements(password: string): PasswordRequirement[] {
  return [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One uppercase letter', met: /[A-Z]/.test(password) },
    { label: 'One lowercase letter', met: /[a-z]/.test(password) },
    { label: 'One number', met: /\d/.test(password) },
    { label: 'One symbol', met: /[^A-Za-z0-9]/.test(password) },
  ]
}

export function isValidPassword(password: string): boolean {
  return passwordRequirements(password).every((requirement) => requirement.met)
}
