import { useTranslation } from 'react-i18next';
import { resolveClip } from '@/core/site/media';
import { useSiteSettings } from '@/core/site/settings';
import { FoxClip } from '@/shared/media/FoxClip';
import foxLogo from '@/shared/brand/logo-hero.png';
import { ButtonLink, IconTile, buttonClassName } from '@/shared/ui';
import styles from './Hero.module.css';

export function Hero() {
  const { t } = useTranslation('shell');
  const { config } = useSiteSettings();
  const clip = resolveClip(config.hero);
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.ambient} aria-hidden="true" />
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
          <div
            className={clip && clip.green === false ? `${styles.stage} ${styles.cinema}` : styles.stage}
            aria-hidden="true"
          >
            <svg className={styles.curve} viewBox="0 0 400 120" preserveAspectRatio="none">
              <path
                pathLength="1"
                d="M0 104 C40 96 52 70 92 78 S150 96 186 64 S246 52 276 58 S336 14 400 12"
              />
            </svg>
            {clip ? (
              <FoxClip {...clip} className={styles.clip} />
            ) : (
              <img className={styles.fox} data-fox="" src={foxLogo} alt="" width={640} height={640} />
            )}
            {(['calculator', 'book', 'clock', 'candles'] as const).map((name) => (
              <span key={name} className={styles.float}>
                <IconTile name={name} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
