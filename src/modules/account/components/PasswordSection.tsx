import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { Icon } from '@/shared/icons';
import { Button, TextField, WidgetCard } from '@/shared/ui';
import { changePassword, requestReauthentication } from '../data/account.repository';
import { fieldErrors, passwordFormSchema } from '../data/account.schemas';
import styles from './account.module.css';

type Outcome = 'saved' | 'weak' | 'same' | 'rate' | 'network' | 'failed' | 'codeSent' | 'codeWrong' | null;

const reasonOf = (error: unknown): { code: string; name: string } => {
  const cause = (error as { cause?: unknown } | null)?.cause ?? error;
  const e = (typeof cause === 'object' && cause !== null ? cause : {}) as { code?: unknown; name?: unknown };
  return { code: typeof e.code === 'string' ? e.code : '', name: typeof e.name === 'string' ? e.name : '' };
};

/** Password change. If the server asks for a recent sign-in ("reauthentication_needed") it emails a one-time code and the same form continues with it. */
export function PasswordSection() {
  const { t } = useTranslation('account');
  const [values, setValues] = useState({ password: '', confirm: '' });
  const [nonce, setNonce] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>(null);

  const submit = async () => {
    const parsed = passwordFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    setOutcome(null);
    try {
      await changePassword(parsed.data.password, nonce?.trim() || undefined);
      setValues({ password: '', confirm: '' });
      setNonce(null);
      setOutcome('saved');
    } catch (error) {
      const { code, name } = reasonOf(error);
      if (code === 'reauthentication_needed' || code === 'reauth_nonce_missing') {
        try {
          if (nonce === null) await requestReauthentication();
          setNonce((n) => n ?? '');
          setOutcome(nonce === null ? 'codeSent' : 'codeWrong');
        } catch (inner) {
          reportError(inner, { moduleId: 'account', code: 'REAUTH_FAILED' });
          setOutcome('failed');
        }
      } else if (code === 'reauthentication_not_valid') setOutcome('codeWrong');
      else if (code === 'same_password') setOutcome('same');
      else if (code === 'weak_password' || name === 'AuthWeakPasswordError') setOutcome('weak');
      else if ((error as { code?: string }).code === 'RATE_LIMITED') setOutcome('rate');
      else if ((error as { code?: string }).code === 'NETWORK') setOutcome('network');
      else {
        reportError(error, { moduleId: 'account', code: 'PASSWORD_CHANGE_FAILED' });
        setOutcome('failed');
      }
    } finally {
      setBusy(false);
    }
  };

  const err = (k: string) => (errors[k] ? t(`validation.${errors[k]}`) : undefined);
  return (
    <WidgetCard title={t('password.title')} size="lg">
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <TextField
          label={t('password.new')}
          type={visible ? 'text' : 'password'}
          dir="ltr"
          autoComplete="new-password"
          hint={t('password.hint')}
          value={values.password}
          error={err('password')}
          onChange={(e) => setValues((v) => ({ ...v, password: e.target.value }))}
          endAdornment={
            <button
              type="button"
              className={styles.topLink}
              aria-label={visible ? t('password.hide') : t('password.show')}
              aria-pressed={visible}
              onClick={() => setVisible((x) => !x)}
            >
              <Icon name={visible ? 'eyeOff' : 'eye'} size={20} />
            </button>
          }
        />
        <TextField
          label={t('password.confirm')}
          type={visible ? 'text' : 'password'}
          dir="ltr"
          autoComplete="new-password"
          value={values.confirm}
          error={err('confirm')}
          onChange={(e) => setValues((v) => ({ ...v, confirm: e.target.value }))}
        />
        {nonce !== null ? (
          <TextField
            label={t('password.code')}
            hint={t('password.codeHint')}
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={nonce}
            onChange={(e) => setNonce(e.target.value)}
          />
        ) : null}
        <div className={styles.actions}>
          <Button type="submit" loading={busy}>
            {t('password.submit')}
          </Button>
        </div>
        <p
          role="status"
          className={outcome === 'saved' || outcome === 'codeSent' ? styles.success : styles.error}
        >
          {outcome ? t(`password.result.${outcome}`) : ''}
        </p>
      </form>
    </WidgetCard>
  );
}
