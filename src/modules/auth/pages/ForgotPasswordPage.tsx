import { useState } from 'react';
import { Link } from 'react-router';
import { toAppError } from '@/core/api/errors';
import { Button, TextField } from '@/shared/ui';
import { useAuthForm } from '../components/useAuthForm';
import styles from '../components/auth.module.css';
import { requestPasswordReset } from '../data/auth.repository';
import { forgotSchema } from '../data/auth.schemas';
import { appUrl } from '../lib/urls';

export default function ForgotPasswordPage() {
  const form = useAuthForm({ email: '' }, forgotSchema);
  const { t } = form;
  const [done, setDone] = useState(false);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('forgot.title')}</h1>
      {done ? (
        // The same message for every email, registered or not.
        <p className={styles.notice} role="status">
          {t('forgot.sent')}
        </p>
      ) : (
        <>
          <p className={styles.text}>{t('forgot.text')}</p>
          <form
            className={styles.form}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void form.submit(
                async (v) => {
                  try {
                    await requestPasswordReset(v.email.trim(), appUrl('/auth/reset-password'));
                  } catch (error) {
                    const app = toAppError(error);
                    if (app.code === 'NETWORK' || app.code === 'RATE_LIMITED' || app.code === 'UNKNOWN')
                      throw app;
                  }
                  setDone(true);
                },
                (error) => form.commonMessage(error),
              );
            }}
          >
            {form.formError ? (
              <p className={styles.formError} role="alert">
                {form.formError}
              </p>
            ) : null}
            <TextField
              label={t('fields.email')}
              type="email"
              name="email"
              autoComplete="email"
              dir="ltr"
              value={form.values.email}
              onChange={(e) => form.set('email')(e.target.value)}
              error={form.fieldError('email')}
            />
            <Button type="submit" size="lg" fullWidth loading={form.busy}>
              {t('forgot.submit')}
            </Button>
          </form>
        </>
      )}
      <div className={styles.links}>
        <Link className={styles.link} to="/auth/login">
          {t('forgot.back')}
        </Link>
      </div>
    </div>
  );
}
