import { useState } from 'react';
import { Link } from 'react-router';
import { Button, TextField } from '@/shared/ui';
import { CaptchaField } from '../components/CaptchaField';
import { useCaptcha } from '../components/useCaptcha';
import { useAuthForm } from '../components/useAuthForm';
import styles from '../components/auth.module.css';
import { requestPasswordReset } from '../data/auth.repository';
import { forgotSchema } from '../data/auth.schemas';
import { appUrl } from '../lib/urls';

export default function ForgotPasswordPage() {
  const form = useAuthForm({ email: '' }, forgotSchema);
  const { t } = form;
  const [done, setDone] = useState(false);
  const captcha = useCaptcha();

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
                  // An unknown email gets the same answer from the server, so every real error here can be shown.
                  await captcha.run((token) =>
                    requestPasswordReset(v.email.trim(), appUrl('/auth/reset-password'), token),
                  );
                  setDone(true);
                },
                { context: 'resetPasswordForEmail' },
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
            <CaptchaField captcha={captcha} />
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
