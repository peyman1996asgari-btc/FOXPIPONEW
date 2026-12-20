import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ZodType } from 'zod';
import { toAppError } from '@/core/api/errors';
import type { AppError } from '@/core/api/errors';
import { fieldErrors } from '../data/auth.schemas';

type Fields = Record<string, string>;

/** Shared form behaviour: validate with Zod, run the action once, turn every failure into a message from i18n. */
export function useAuthForm<T extends Fields>(initial: T, schema: ZodType) {
  const { t } = useTranslation('auth');
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Fields>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (name: keyof T) => (value: string) => setValues((v) => ({ ...v, [name]: value }));
  const fieldError = (name: string): string | undefined =>
    errors[name] ? t(`validation.${errors[name]}`) : undefined;
  /** Text for the codes every form treats the same. Other codes are handled by the caller. */
  const commonMessage = (error: AppError): string | null =>
    error.code === 'NETWORK' || error.code === 'RATE_LIMITED' || error.code === 'UNKNOWN'
      ? t(`errors.${error.code}`, { ns: 'common' })
      : null;

  async function submit(
    action: (v: T) => Promise<void>,
    onError: (error: AppError) => string | null,
  ): Promise<void> {
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    setBusy(true);
    try {
      await action(values);
    } catch (error) {
      const message = onError(toAppError(error));
      if (message) setFormError(message);
    } finally {
      setBusy(false);
    }
  }

  return { t, values, set, fieldError, formError, busy, submit, commonMessage };
}
