import { AppError } from '@/core/api/errors';
import { reportError } from '@/core/errors/report';

/** What really went wrong, in the words of this module. The person gets a message for each reason; the raw error stays in the console. */
export type AuthReason =
  | 'NOT_CONFIGURED'
  | 'INVALID_CREDENTIALS'
  | 'EMAIL_NOT_CONFIRMED'
  | 'ACCOUNT_EXISTS'
  | 'WEAK_PASSWORD'
  | 'SAME_PASSWORD'
  | 'EMAIL_INVALID'
  | 'RATE_LIMITED'
  | 'NETWORK'
  | 'CAPTCHA_FAILED'
  | 'SIGNUP_DISABLED'
  | 'SESSION_EXPIRED'
  | 'SERVER'
  | 'UNKNOWN';

export interface AuthFailure {
  reason: AuthReason;
  /** Short id the person can quote; only for failures we cannot explain. */
  ref?: string;
  /** For WEAK_PASSWORD: what the server said is missing (length, characters, pwned). */
  weakReasons?: string[];
}

interface RawError {
  name?: unknown;
  code?: unknown;
  status?: unknown;
  message?: unknown;
  reasons?: unknown;
}

const unwrap = (error: unknown): unknown =>
  error instanceof AppError && error.cause !== undefined ? error.cause : error;

const str = (v: unknown): string => (typeof v === 'string' ? v : '');

/** Maps what Supabase (GoTrue) answered to a reason. The answer's `code` is the reliable part; the status is the fallback. */
export function classifyAuthError(error: unknown): AuthFailure {
  const raw = unwrap(error);
  if (raw === 'NOT_CONFIGURED') return { reason: 'NOT_CONFIGURED' };
  if (raw instanceof TypeError) return { reason: 'NETWORK' };
  const e = (typeof raw === 'object' && raw !== null ? raw : {}) as RawError;
  const code = str(e.code);
  const name = str(e.name);
  const status = typeof e.status === 'number' ? e.status : 0;

  if (name === 'AuthRetryableFetchError' && (status === 0 || status === undefined))
    return { reason: 'NETWORK' };
  switch (code) {
    case 'invalid_credentials':
      return { reason: 'INVALID_CREDENTIALS' };
    case 'email_not_confirmed':
      return { reason: 'EMAIL_NOT_CONFIRMED' };
    case 'user_already_exists':
    case 'email_exists':
      return { reason: 'ACCOUNT_EXISTS' };
    case 'weak_password':
      return { reason: 'WEAK_PASSWORD', weakReasons: Array.isArray(e.reasons) ? e.reasons.map(String) : [] };
    case 'same_password':
      return { reason: 'SAME_PASSWORD' };
    case 'email_address_invalid':
    case 'validation_failed':
      return { reason: 'EMAIL_INVALID' };
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
    case 'over_sms_send_rate_limit':
      return { reason: 'RATE_LIMITED' };
    case 'captcha_failed':
      return { reason: 'CAPTCHA_FAILED' };
    case 'signup_disabled':
    case 'email_provider_disabled':
      return { reason: 'SIGNUP_DISABLED' };
    case 'session_not_found':
    case 'session_expired':
    case 'bad_jwt':
    case 'otp_expired':
      return { reason: 'SESSION_EXPIRED' };
    default:
  }
  if (name === 'AuthWeakPasswordError')
    return { reason: 'WEAK_PASSWORD', weakReasons: Array.isArray(e.reasons) ? e.reasons.map(String) : [] };
  if (name === 'AuthSessionMissingError') return { reason: 'SESSION_EXPIRED' };
  if (status === 429) return { reason: 'RATE_LIMITED' };
  if (status >= 500) return { reason: 'SERVER', ref: newRef() };
  return { reason: 'UNKNOWN', ref: newRef() };
}

function newRef(): string {
  const bytes = new Uint8Array(3);
  globalThis.crypto.getRandomValues(bytes);
  return `E-${[...bytes]
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

/** Writes the technical cause to the console, so the owner can see it (F12). Only name, code, status and message are written: never the password, the token or the request. */
export function logAuthFailure(action: string, error: unknown, failure: AuthFailure): void {
  const raw = unwrap(error);
  const e = (typeof raw === 'object' && raw !== null ? raw : {}) as RawError;
  reportError(
    {
      action,
      reason: failure.reason,
      ref: failure.ref,
      name: str(e.name),
      code: str(e.code),
      status: e.status,
      message: str(e.message) || String(raw),
    },
    { moduleId: 'auth', code: `AUTH_${failure.reason}` },
  );
}
