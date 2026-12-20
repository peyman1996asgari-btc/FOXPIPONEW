import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Button } from '@/shared/ui';
import { PasswordField } from '../components/PasswordField';
import { PasswordStrength } from '../components/PasswordStrength';
import { useAuthForm } from '../components/useAuthForm';
import styles from '../components/auth.module.css';
import { clearRecovery, useRecoveryActive } from '../auth.session';
import { updatePassword } from '../data/auth.repository';
import { resetSchema } from '../data/auth.schemas';

export default function ResetPasswordPage() {
  const form = useAuthForm({ password: '', confirm: '' }, resetSchema);
  const { t } = form;
  const navigate = useNavigate();
  const recovery = useRecoveryActive();
  // After a successful save the recovery flag is cleared; this keeps the page from sending the person back to "forgot password" while they leave for /app.
  const [finished, setFinished] = useState(false);

  // A new password is accepted only through a valid recovery link; anything else goes back to "forgot password".
  if (!recovery && !finished) return <Navigate to="/auth/forgot-password" replace />;

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('reset.title')}</h1>
      <p className={styles.text}>{t('reset.text')}</p>
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit(
            async (v) => {
              await updatePassword(v.password);
              setFinished(true);
              clearRecovery();
              navigate('/app', { replace: true });
            },
            { context: 'updatePassword' },
          );
        }}
      >
        {form.formError ? (
          <p className={styles.formError} role="alert">
            {form.formError}
          </p>
        ) : null}
        <PasswordField
          label={t('fields.newPassword')}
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
        <Button type="submit" size="lg" fullWidth loading={form.busy}>
          {t('reset.submit')}
        </Button>
      </form>
    </div>
  );
}
