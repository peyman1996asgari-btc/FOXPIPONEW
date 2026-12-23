import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { captchaSiteKey, loadTurnstile } from '../lib/captcha';
import type { CaptchaState } from './useCaptcha';
import styles from './auth.module.css';

/** The "I am not a robot" box. Renders nothing when no site key is configured. */
export function CaptchaField({ captcha }: { captcha: CaptchaState }) {
  const { t, i18n } = useTranslation('auth');
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  const { enabled, setToken, resetKey } = captcha;

  useEffect(() => {
    const key = captchaSiteKey();
    if (!enabled || !key || !host.current) return;
    let widget: string | null = null;
    let api: Awaited<ReturnType<typeof loadTurnstile>> | null = null;
    let live = true;
    setFailed(false);
    loadTurnstile()
      .then((turnstile) => {
        if (!live || !host.current) return;
        api = turnstile;
        widget = turnstile.render(host.current, {
          sitekey: key,
          theme: 'dark',
          language: i18n.language === 'fa' ? 'fa' : 'en',
          callback: (token) => setToken(token),
          'expired-callback': () => setToken(null),
          'error-callback': () => {
            setToken(null);
            setFailed(true);
          },
        });
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (api && widget) api.remove(widget);
    };
  }, [enabled, resetKey, i18n.language, setToken]);

  if (!enabled) return null;
  return (
    <div>
      <div ref={host} />
      {failed ? (
        <p className={styles.formError} role="alert">
          {t('captcha.loadFailed')}
        </p>
      ) : null}
    </div>
  );
}
