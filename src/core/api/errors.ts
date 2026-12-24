export type ErrorCode =
  | 'AUTH_REQUIRED'
  | 'FORBIDDEN'
  | 'VALIDATION_FAILED'
  | 'NOT_FOUND'
  | 'MODULE_DISABLED'
  | 'MODULE_UPDATING'
  | 'RATE_LIMITED'
  | 'NETWORK'
  | 'UNKNOWN';

/** The only error type the app shows. The text for the person always comes from common:errors.<CODE>, never from the raw message. */
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly cause?: unknown,
    public readonly details?: unknown,
  ) {
    super(code);
  }
}

export type ApiResult<T> =
  { ok: true; data: T } | { ok: false; error: { code: ErrorCode; details?: unknown } };

interface ErrorLike {
  name?: unknown;
  code?: unknown;
  status?: unknown;
  message?: unknown;
}

/** Database requests do not throw when the connection fails: they return a plain object with an empty code and the fetch error as text. */
const isOfflineResult = (e: ErrorLike): boolean =>
  !e.code && typeof e.message === 'string' && /^(TypeError|FetchError|AbortError):/.test(e.message);

/** Maps whatever Supabase or fetch threw to an AppError. A database 42501 (row level security) is FORBIDDEN, a network failure is NETWORK. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const e = (typeof error === 'object' && error !== null ? error : {}) as ErrorLike;
  if (error instanceof TypeError || e.name === 'AuthRetryableFetchError' || isOfflineResult(e))
    return new AppError('NETWORK', error);
  if (e.status === 429 || e.code === 'over_email_send_rate_limit' || e.code === 'over_request_rate_limit')
    return new AppError('RATE_LIMITED', error);
  if (e.code === '42501') return new AppError('FORBIDDEN', error);
  if (e.name === 'AuthApiError' || e.name === 'AuthSessionMissingError')
    return new AppError('AUTH_REQUIRED', error);
  return new AppError('UNKNOWN', error);
}
