import { Link, Navigate, useNavigate } from 'react-router';
import { useSession } from '@/core/session/store';
import { Button, TextField } from '@/shared/ui';
import { CaptchaField } from '../components/CaptchaField';
import { GoogleButton } from '../components/GoogleButton';
import { useCaptcha } from '../components/useCaptcha';
import { PasswordField } from '../components/PasswordField';
import { PasswordStrength } from '../components/PasswordStrength';
import { useAuthForm } from '../components/useAuthForm';
import styles from '../components/auth.module.css';
import { classifyAuthError } from '../auth.errors';
import { signUp } from '../data/auth.repository';
import { registerSchema } from '../data/auth.schemas';
import { appUrl } from '../lib/urls';

export default function RegisterPage() {
  const form = useAuthForm({ email: '', password: '', confirm: '' }, registerSchema);
  const { t } = form;
  const navigate = useNavigate();
  const session = useSession();
  const captcha = useCaptcha();

  if (session.status === 'authenticated') return <Navigate to="/app" replace />;

  const goToVerify = (email: string) => navigate('/auth/verify-email', { state: { email } });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('register.title')}</h1>
      <p className={styles.text}>{t('register.text')}</p>
      <GoogleButton />
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit(
            async (v) => {
              const email = v.email.trim();
              try {
                await captcha.run((token) => signUp(email, v.password, appUrl('/auth/login'), token));
              } catch (error) {
                // Only "this email already has an account" looks like success (the page after sign-up is the same for everyone,
                // so nobody learns which emails exist). Every other problem is shown with its real reason.
                if (classifyAuthError(error).reason !== 'ACCOUNT_EXISTS') throw error;
              }
              goToVerify(email);
            },
            { context: 'signUp' },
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
        <PasswordField
          label={t('fields.password')}
          name="password"
          autoComplete="new-password"
          hint={t('register.passwordHint')}
          value={form.values.password}
          onChange={(e) => form.set('password')(e.target.value)}
          error={form.fieldError('password')}
        />
        <PasswordStrength password={form.values.password} />
        <PasswordField
          label={t('fields.confirm')}
          name="confirm"
          autoComplete="new-password"
          value={form.values.confirm}
          onChange={(e) => form.set('confirm')(e.target.value)}
          error={form.fieldError('confirm')}
        />
        <CaptchaField captcha={captcha} />
        <Button type="submit" size="lg" fullWidth loading={form.busy}>
          {t('register.submit')}
        </Button>
      </form>
      <div className={styles.links}>
        <Link className={styles.link} to="/auth/login">
          {t('register.haveAccount')}
        </Link>
      </div>
    </div>
  );
}
