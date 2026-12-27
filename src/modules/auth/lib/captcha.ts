/** Cloudflare Turnstile ("I am not a robot"). The site key is public. The check itself is enforced by Supabase on the server
 *  (Authentication > Attack Protection), which validates the token with the secret key that never reaches this app. */
export const captchaSiteKey = (): string | undefined => import.meta.env.VITE_TURNSTILE_SITE_KEY || undefined;
export const captchaEnabled = (): boolean => Boolean(captchaSiteKey());

export interface TurnstileApi {
  render: (
    el: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'dark' | 'light' | 'auto';
      language?: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
    },
  ) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let loading: Promise<TurnstileApi> | null = null;

/** Loads the Turnstile script once. */
export function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loading ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = TURNSTILE_SRC;
    script.async = true;
    script.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile missing'));
    script.onerror = () => {
      loading = null;
      reject(new Error('turnstile blocked'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Error shaped like the server's own answer, so it is classified (and worded) as CAPTCHA_FAILED. */
export const captchaRequiredError = () => ({
  name: 'AuthApiError',
  code: 'captcha_failed',
  status: 400,
  message: 'captcha token missing',
});
