import { isRecord } from './guards'

export interface JwtClaims {
  sub: string | null
  email: string | null
  name: string | null
  exp: number | null
  aud: string | null
  iss: string | null
}

function base64UrlToBytes(value: string): Uint8Array | null {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=')
  try {
    const binary = atob(padded)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index)
    }
    return bytes
  } catch {
    return null
  }
}

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const payload = parts[1]
  if (!payload) return null
  const bytes = base64UrlToBytes(payload)
  if (!bytes) return null
  try {
    const json = new TextDecoder().decode(bytes)
    const parsed: unknown = JSON.parse(json)
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function readClaims(token: string): JwtClaims | null {
  const payload = decodeJwtPayload(token)
  if (!payload) return null

  const audValue = payload.aud
  const aud =
    typeof audValue === 'string'
      ? audValue
      : Array.isArray(audValue) && typeof audValue[0] === 'string'
        ? audValue[0]
        : null

  return {
    sub: typeof payload.sub === 'string' ? payload.sub : null,
    email: typeof payload.email === 'string' ? payload.email : null,
    name: typeof payload.name === 'string' ? payload.name : null,
    exp: typeof payload.exp === 'number' && Number.isFinite(payload.exp) ? payload.exp : null,
    aud,
    iss: typeof payload.iss === 'string' ? payload.iss : null,
  }
}

export interface ClaimExpectations {
  userPoolId: string | null
  clientId: string | null
}

/** Returns human-readable problems with the decoded token claims (not a signature check). */
export function validateClaims(claims: JwtClaims, expected: ClaimExpectations): string[] {
  const issues: string[] = []
  const nowSeconds = Math.floor(Date.now() / 1000)

  if (!claims.sub) issues.push('the token has no subject')
  if (claims.exp !== null && claims.exp <= nowSeconds) issues.push('the token is already expired')

  if (expected.clientId) {
    if (!claims.aud) {
      issues.push('the token has no audience')
    } else if (claims.aud !== expected.clientId) {
      issues.push('the token audience does not match the configured Cognito client')
    }
  }

  if (expected.userPoolId) {
    if (!claims.iss) {
      issues.push('the token has no issuer')
    } else if (!claims.iss.endsWith(`/${expected.userPoolId}`)) {
      issues.push('the token issuer does not match the configured Cognito user pool')
    }
  }

  return issues
}
