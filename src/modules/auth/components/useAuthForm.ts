import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ZodType } from 'zod';
import { classifyAuthError, logAuthFailure } from '../auth.errors';
import type { AuthFailure } from '../auth.errors';
import { fieldErrors } from '../data/auth.schemas';

type Fields = Record<string, string>;

/** Shared form behaviour: validate with Zod, run the action once, turn every failure into a precise message. The form keeps what the person typed. */
export function useAuthForm<T extends Fields>(initial: T, schema: ZodType) {
  const { t } = useTranslation('auth');
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Fields>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const set = (name: keyof T) => (value: string) => setValues((v) => ({ ...v, [name]: value }));
  const fieldError = (name: string): string | undefined =>
    errors[name] ? t(`validation.${errors[name]}`) : undefined;

  /** The message for a failure. The raw cause goes to the console; the person reads the reason and what to do next. */
  const describe = (failure: AuthFailure): string => {
    const key = `errors.${failure.reason}`;
    let text = t(key);
    if (failure.reason === 'WEAK_PASSWORD' && failure.weakReasons?.length) {
      const known = failure.weakReasons.filter((r) => ['length', 'characters', 'pwned'].includes(r));
      if (known.length) text = `${text} ${known.map((r) => t(`weak.${r}`)).join(' ')}`;
    }
    return failure.ref ? `${text} ${t('errors.ref', { ref: failure.ref })}` : text;
  };

  async function submit(
    action: (v: T) => Promise<void>,
    options: {
      context: string;
      /** Replaces the message of some reasons (for example the single login message). */ override?: Partial<
        Record<AuthFailure['reason'], string>
      >;
    },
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
      const failure = classifyAuthError(error);
      logAuthFailure(options.context, error, failure);
      setFormError(options.override?.[failure.reason] ?? describe(failure));
    } finally {
      setBusy(false);
    }
  }

  return { t, values, set, fieldError, formError, busy, submit, describe };
}
