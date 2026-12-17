import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/shared/ui';
import styles from './AuthPlaceholderPage.module.css';

/** Stand-in for the login and registration forms (the auth module arrives in M5). */
export function AuthPlaceholderPage() {
  const { t } = useTranslation('shell');
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('auth.placeholderTitle')}</h1>
      <p className={styles.text}>{t('auth.placeholderText')}</p>
      <ButtonLink to="/" variant="secondary" fullWidth>
        {t('actions.backHome', { ns: 'common' })}
      </ButtonLink>
    </div>
  );
}
