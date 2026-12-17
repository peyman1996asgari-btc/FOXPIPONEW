import { useTranslation } from 'react-i18next';
import { ButtonLink } from '@/shared/ui';
import styles from './CtaClose.module.css';

export function CtaClose() {
  const { t } = useTranslation('shell');
  return (
    <section className={styles.section} aria-labelledby="cta-title">
      <div className={styles.card}>
        <div className={styles.glow} aria-hidden="true" />
        <h2 id="cta-title">{t('public.cta.title')}</h2>
        <p className={styles.text}>{t('public.cta.text')}</p>
        <ButtonLink to="/auth/login" variant="brand" size="lg">
          {t('public.cta.button')}
        </ButtonLink>
      </div>
    </section>
  );
}
