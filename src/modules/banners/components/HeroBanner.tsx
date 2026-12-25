import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ButtonLink, cx } from '@/shared/ui';
import plan from '../assets/plan.svg';
import protect from '../assets/protect.svg';
import review from '../assets/review.svg';
import styles from './banners.module.css';

const BANNERS = [
  { id: 'protect', art: protect, to: '/app/calculator' },
  { id: 'plan', art: plan, to: '/app/calculator' },
  { id: 'review', art: review, to: '/app/journal' },
] as const;

/** One banner at a time. It turns by itself unless the person is on it or prefers less motion. */
export default function HeroBanner() {
  const { t } = useTranslation('banners');
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const banner = BANNERS[index]!;

  useEffect(() => {
    if (held || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % BANNERS.length), 8000);
    return () => clearTimeout(timer);
  }, [index, held]);

  return (
    <section
      className={styles.hero}
      aria-label={t('label')}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div key={banner.id} className={styles.copy}>
        <p className={styles.topic}>{t(`${banner.id}.topic`)}</p>
        <h2 className={styles.title}>{t(`${banner.id}.title`)}</h2>
        <p className={styles.text}>{t(`${banner.id}.text`)}</p>
        <ButtonLink to={banner.to}>{t(`${banner.id}.button`)}</ButtonLink>
      </div>
      <Link to={banner.to} className={styles.art} tabIndex={-1} aria-hidden="true">
        <img key={banner.id} src={banner.art} alt="" width="1600" height="900" />
      </Link>
      <div className={styles.dots}>
        {BANNERS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            className={cx(styles.dot, i === index && styles.current)}
            aria-label={t('show', { n: i + 1 })}
            aria-current={i === index}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
    </section>
  );
}
