import { Link, Navigate, useNavigate } from 'react-router';
import { toAppError } from '@/core/api/errors';
import { useSession } from '@/core/session/store';
import { Button, TextField } from '@/shared/ui';
import { useAuthForm } from '../components/useAuthForm';
import styles from '../components/auth.module.css';
import { signUp } from '../data/auth.repository';
import { registerSchema } from '../data/auth.schemas';
import { appUrl } from '../lib/urls';

export default function RegisterPage() {
  const form = useAuthForm({ email: '', password: '', confirm: '' }, registerSchema);
  const { t } = form;
  const navigate = useNavigate();
  const session = useSession();

  if (session.status === 'authenticated') return <Navigate to="/app" replace />;

  const goToVerify = (email: string) => navigate('/auth/verify-email', { state: { email } });

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('register.title')}</h1>
      <p className={styles.text}>{t('register.text')}</p>
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit(
            async (v) => {
              const email = v.email.trim();
              try {
                await signUp(email, v.password, appUrl('/auth/login'));
              } catch (error) {
                // Only problems the person can act on stop here. A refusal such as "already registered" looks exactly like success,
                // so the form never reveals whether an email has an account.
                const app = toAppError(error);
                if (app.code === 'NETWORK' || app.code === 'RATE_LIMITED' || app.code === 'UNKNOWN')
                  throw app;
              }
              goToVerify(email);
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
        <TextField
          label={t('fields.password')}
          type="password"
          name="password"
          autoComplete="new-password"
          dir="ltr"
          hint={t('register.passwordHint')}
          value={form.values.password}
          onChange={(e) => form.set('password')(e.target.value)}
          error={form.fieldError('password')}
        />
        <TextField
          label={t('fields.confirm')}
          type="password"
          name="confirm"
          autoComplete="new-password"
          dir="ltr"
          value={form.values.confirm}
          onChange={(e) => form.set('confirm')(e.target.value)}
          error={form.fieldError('confirm')}
        />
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
