import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useSession } from '@/core/session/store';
import { Button, TextField } from '@/shared/ui';
import { CaptchaField } from '../components/CaptchaField';
import { GoogleButton } from '../components/GoogleButton';
import { useCaptcha } from '../components/useCaptcha';
import { PasswordField } from '../components/PasswordField';
import { useAuthForm } from '../components/useAuthForm';
import styles from '../components/auth.module.css';
import { applySession } from '../auth.session';
import { signIn } from '../data/auth.repository';
import { loginSchema } from '../data/auth.schemas';
import { safeNext } from '../lib/safeNext';

export default function LoginPage() {
  const form = useAuthForm({ email: '', password: '' }, loginSchema);
  const { t } = form;
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const session = useSession();
  const captcha = useCaptcha();

  if (session.status === 'authenticated') return <Navigate to={next} replace />;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('login.title')}</h1>
      <GoogleButton />
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit(
            async (v) => {
              const s = await captcha.run((token) => signIn(v.email.trim(), v.password, token));
              // The session is applied before leaving, so the guard of the next page already sees the signed-in person.
              await applySession(s);
              navigate(next, { replace: true });
            },
            // A wrong email and a wrong password give the same message: nobody learns whether an email has an account.
            { context: 'signIn', override: { INVALID_CREDENTIALS: t('login.failed') } },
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
          autoComplete="current-password"
          value={form.values.password}
          onChange={(e) => form.set('password')(e.target.value)}
          error={form.fieldError('password')}
        />
        <CaptchaField captcha={captcha} />
        <Button type="submit" size="lg" fullWidth loading={form.busy}>
          {t('login.submit')}
        </Button>
      </form>
      <div className={styles.links}>
        <Link className={styles.link} to="/auth/forgot-password">
          {t('login.forgot')}
        </Link>
        <Link className={styles.link} to="/auth/register">
          {t('login.noAccount')}
        </Link>
      </div>
    </div>
  );
}
