import { useTranslation } from 'react-i18next';
import foxLogo from '@/shared/brand/logo-hero.png';
import { ButtonLink, buttonClassName } from '@/shared/ui';
import styles from './Hero.module.css';

export function Hero() {
  const { t } = useTranslation('shell');
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.ambient} aria-hidden="true" />
      <div className={styles.mesh} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{t('public.hero.eyebrow')}</p>
          <h1 id="hero-title">{t('public.hero.title')}</h1>
          <p className={styles.lead}>{t('public.hero.subtitle')}</p>
          <div className={styles.actions}>
            <ButtonLink to="/auth/login" variant="brand" size="lg">
              {t('public.hero.ctaPrimary')}
            </ButtonLink>
            <a className={buttonClassName({ variant: 'secondary', size: 'lg' })} href="/#principles">
              {t('public.hero.ctaSecondary')}
            </a>
          </div>
        </div>
        <div className={styles.visual}>
          <img className={styles.fox} src={foxLogo} alt="" width={640} height={640} />
        </div>
      </div>
    </section>
  );
}
