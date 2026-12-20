import { z } from 'zod';

// Messages are i18n keys under auth:validation.*, never text.
export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 72;

const email = z.string().trim().min(1, 'required').email('emailInvalid');
const password = z.string().min(PASSWORD_MIN, 'passwordShort').max(PASSWORD_MAX, 'passwordLong');

export const loginSchema = z.object({ email, password: z.string().min(1, 'required') });

export const registerSchema = z
  .object({ email, password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'passwordMismatch' });

export const forgotSchema = z.object({ email });

export const resetSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'passwordMismatch' });

/** First error key of every field, or null when the input is valid. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !(field in out)) out[field] = issue.message;
  }
  return out;
}
