import { useTranslation } from 'react-i18next';
import { passwordStrength } from '../lib/passwordStrength';
import styles from './auth.module.css';

/** Three-step meter under the new-password field. A hint only; the real checks are the length rule and the server. */
export function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation('auth');
  const level = passwordStrength(password);
  if (!level) return null;
  const steps = { weak: 1, medium: 2, strong: 3 }[level];
  return (
    <div className={styles.strength} data-level={level}>
      <div className={styles.strengthBars} aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <span key={n} className={n <= steps ? styles.barOn : styles.bar} />
        ))}
      </div>
      <p role="status" aria-live="polite" className={styles.strengthText}>
        {t('strength.label')}: <strong>{t(`strength.${level}`)}</strong>
      </p>
    </div>
  );
}
