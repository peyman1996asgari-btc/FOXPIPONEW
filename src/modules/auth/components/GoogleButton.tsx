import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fetchAuthProviders } from '@/core/api/supabase';
import { reportError } from '@/core/errors/report';
import { Button } from '@/shared/ui';
import { classifyAuthError, logAuthFailure } from '../auth.errors';
import { signInWithGoogle } from '../data/auth.repository';
import { appUrl } from '../lib/urls';
import styles from './auth.module.css';

/** The address carries an error after Google (or Supabase) sent the person back unsuccessfully. */
const returnedWithError = (): boolean => {
  const raw = `${window.location.hash.replace(/^#/, '')}&${window.location.search.replace(/^\?/, '')}`;
  const p = new URLSearchParams(raw);
  return p.has('error') && !/(^|&)type=recovery(&|$)/.test(raw);
};

/** "Continue with Google". Shown only when the Supabase project really has the Google provider switched on. */
export function GoogleButton() {
  const { t } = useTranslation('auth');
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (returnedWithError()) setError(t('oauth.failed'));
  }, [t]);

  useEffect(() => {
    let live = true;
    fetchAuthProviders()
      .then((p) => live && setEnabled(p.google))
      .catch((e) => reportError(e, { moduleId: 'auth', code: 'AUTH_PROVIDERS_FAILED' }));
    return () => {
      live = false;
    };
  }, []);

  if (!enabled)
    return error ? (
      <p className={styles.formError} role="alert">
        {error}
      </p>
    ) : null;
  return (
    <div className={styles.oauth}>
      {error ? (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      ) : null}
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        loading={busy}
        onClick={() => {
          setBusy(true);
          setError(null);
          signInWithGoogle(appUrl('/auth/login')).catch((e) => {
            const failure = classifyAuthError(e);
            logAuthFailure('signInWithGoogle', e, failure);
            setError(t(`errors.${failure.reason}`));
            setBusy(false);
          });
        }}
      >
        {t('oauth.google')}
      </Button>
      <p className={styles.divider}>{t('oauth.or')}</p>
    </div>
  );
}
