import { config } from '../config'
import { ApiError, isApiError } from '../lib/errors'
import type {
  ConfirmForgotPasswordRequest,
  ForgotPasswordRequest,
  LoginRequest,
  LoginResponse,
  MessageResponse,
  RefreshRequest,
  RefreshResponse,
  RegisterRequest,
  RegisterResponse,
  VerifyRequest,
} from '../types/api'
import { rawRequest } from './http'
import {
  parseLoginResponse,
  parseMessageResponse,
  parseRefreshResponse,
  parseRegisterResponse,
} from './parsers'

const AUTH_TIMEOUT_MS = 20_000

async function postAuth(body: unknown): Promise<unknown> {
  const response = await rawRequest({
    method: 'POST',
    path: config.authPath,
    body,
    timeoutMs: AUTH_TIMEOUT_MS,
  })
  return response.data
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const body: LoginRequest = { operation: 'login', email, password }
  try {
    return parseLoginResponse(await postAuth(body))
  } catch (error) {
    if (isApiError(error) && error.kind === 'unauthorized') {
      throw new ApiError('validation', 'Incorrect email or password.', {
        status: error.status,
        code: error.code,
        requestId: error.requestId,
        cause: error,
      })
    }
    throw error
  }
}

export async function register(
  email: string,
  password: string,
  name: string,
): Promise<RegisterResponse> {
  const body: RegisterRequest = {
    operation: 'register',
    email,
    password,
    ...(name.trim() !== '' ? { name: name.trim() } : {}),
  }
  return parseRegisterResponse(await postAuth(body))
}

export async function verifyEmail(email: string, code: string): Promise<MessageResponse> {
  const body: VerifyRequest = {
    operation: 'verify',
    email,
    confirmation_code: code.trim(),
  }
  return parseMessageResponse(await postAuth(body), 'Email verified successfully.')
}

export async function requestPasswordReset(email: string): Promise<MessageResponse> {
  const body: ForgotPasswordRequest = { operation: 'forgot_password', email }
  return parseMessageResponse(
    await postAuth(body),
    'If an account exists for this email, a reset code has been sent.',
  )
}

export async function confirmPasswordReset(
  email: string,
  code: string,
  newPassword: string,
): Promise<MessageResponse> {
  const body: ConfirmForgotPasswordRequest = {
    operation: 'confirm_forgot_password',
    email,
    confirmation_code: code.trim(),
    new_password: newPassword,
  }
  return parseMessageResponse(await postAuth(body), 'Password reset successfully.')
}

export async function refreshAuthToken(refreshToken: string): Promise<RefreshResponse> {
  const body: RefreshRequest = {
    operation: 'refresh_token',
    refresh_token: refreshToken,
  }
  return parseRefreshResponse(await postAuth(body))
}
