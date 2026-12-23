import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { classifyAuthError, logAuthFailure } from '../auth.errors';
import { Button } from '@/shared/ui';
import { CaptchaField } from '../components/CaptchaField';
import { useCaptcha } from '../components/useCaptcha';
import { useTranslation } from 'react-i18next';
import styles from '../components/auth.module.css';
import { resendSignupEmail } from '../data/auth.repository';
import { appUrl } from '../lib/urls';

export const RESEND_SECONDS = 60;

export default function VerifyEmailPage() {
  const { t } = useTranslation('auth');
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email;
  // The first email was just sent, so the first countdown starts now.
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const captcha = useCaptcha();

  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  async function resend() {
    if (!email) return;
    setBusy(true);
    setError(null);
    try {
      await captcha.run((token) => resendSignupEmail(email, appUrl('/auth/login'), token));
      setSent(true);
      setLeft(RESEND_SECONDS);
    } catch (e) {
      const failure = classifyAuthError(e);
      logAuthFailure('resend', e, failure);
      const text = t(`errors.${failure.reason}`);
      setError(failure.ref ? `${text} ${t('errors.ref', { ref: failure.ref })}` : text);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('verify.title')}</h1>
      <p className={styles.text}>{t('verify.text')}</p>
      {sent ? (
        <p className={styles.notice} role="status">
          {t('verify.sent')}
        </p>
      ) : null}
      {error ? (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      ) : null}
      {email ? <CaptchaField captcha={captcha} /> : null}
      {email ? (
        <Button
          variant="secondary"
          fullWidth
          disabled={left > 0}
          loading={busy}
          onClick={() => void resend()}
        >
          {left > 0 ? t('verify.resendIn', { seconds: left }) : t('verify.resend')}
        </Button>
      ) : null}
      <div className={styles.links}>
        <Link className={styles.link} to="/auth/login">
          {t('verify.backToLogin')}
        </Link>
      </div>
    </div>
  );
}
