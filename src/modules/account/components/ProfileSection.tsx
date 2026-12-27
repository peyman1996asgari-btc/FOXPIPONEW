import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { Button, TextField, WidgetCard } from '@/shared/ui';
import { setProfile, useProfileState } from '../account.store';
import { saveProfile } from '../data/account.repository';
import { fieldErrors, profileFormSchema } from '../data/account.schemas';
import styles from './account.module.css';

/** Display name (shown in the app) and the optional first and last name. */
export function ProfileSection() {
  const { t } = useTranslation('account');
  const session = useSession();
  const { profile } = useProfileState();
  const [values, setValues] = useState({ displayName: '', firstName: '', lastName: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'saved' | 'failed' | null>(null);

  useEffect(() => {
    setValues({ displayName: profile.displayName, firstName: profile.firstName, lastName: profile.lastName });
  }, [profile.displayName, profile.firstName, profile.lastName]);

  const set = (k: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  const submit = async () => {
    if (session.status !== 'authenticated') return;
    const parsed = profileFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    setResult(null);
    try {
      const saved = await saveProfile(session.user.id, {
        display_name: parsed.data.displayName || null,
        first_name: parsed.data.firstName || null,
        last_name: parsed.data.lastName || null,
      });
      setProfile(saved);
      setResult('saved');
    } catch (error) {
      reportError(error, { moduleId: 'account', code: 'PROFILE_SAVE_FAILED' });
      setResult('failed');
    } finally {
      setBusy(false);
    }
  };

  const err = (k: string) => (errors[k] ? t(`validation.${errors[k]}`) : undefined);
  return (
    <WidgetCard title={t('profile.title')} size="lg">
      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <TextField
          label={t('profile.displayName')}
          hint={t('profile.displayNameHint')}
          value={values.displayName}
          maxLength={60}
          autoComplete="nickname"
          error={err('displayName')}
          onChange={set('displayName')}
        />
        <TextField
          label={t('profile.firstName')}
          value={values.firstName}
          maxLength={60}
          autoComplete="given-name"
          error={err('firstName')}
          onChange={set('firstName')}
        />
        <TextField
          label={t('profile.lastName')}
          value={values.lastName}
          maxLength={60}
          autoComplete="family-name"
          error={err('lastName')}
          onChange={set('lastName')}
        />
        <div className={styles.actions}>
          <Button type="submit" loading={busy}>
            {t('save')}
          </Button>
        </div>
        <p role="status" className={result === 'failed' ? styles.error : styles.success}>
          {result ? t(`profile.${result}`) : ''}
        </p>
      </form>
    </WidgetCard>
  );
}
