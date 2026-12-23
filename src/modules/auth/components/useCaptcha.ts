import { useCallback, useState } from 'react';
import { captchaEnabled, captchaRequiredError } from '../lib/captcha';

/** State of the bot check for one form. When no site key is set the check is off and `run` simply runs the action. */
export function useCaptcha() {
  const enabled = captchaEnabled();
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const reset = useCallback(() => {
    setToken(null);
    setResetKey((k) => k + 1);
  }, []);

  /** Runs `action` with the token. A token works once, so the widget is renewed afterwards, success or not. */
  async function run<T>(action: (captchaToken?: string) => Promise<T>): Promise<T> {
    if (!enabled) return action(undefined);
    if (!token) throw captchaRequiredError();
    try {
      return await action(token);
    } finally {
      reset();
    }
  }

  return { enabled, token, setToken, resetKey, reset, run };
}

export type CaptchaState = ReturnType<typeof useCaptcha>;
