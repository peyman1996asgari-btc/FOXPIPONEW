import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { Section } from './Section';
import styles from './Cards.module.css';

/** Only capabilities that are approved in the architecture (journal first, education and risk alerts later). */
const ITEMS: ReadonlyArray<{ id: string; icon: IconName }> = [
  { id: 'journal', icon: 'book' },
  { id: 'education', icon: 'education' },
  { id: 'risk', icon: 'risk' },
];

export function Features() {
  const { t } = useTranslation('shell');
  return (
    <Section id="features" title={t('public.features.title')} subtitle={t('public.features.subtitle')}>
      <ul className={`${styles.grid} ${styles.three}`}>
        {ITEMS.map((item) => (
          <li key={item.id} className={styles.card}>
            <span className={styles.icon}>
              <Icon name={item.icon} size={24} />
            </span>
            <h3>{t(`public.features.items.${item.id}.title`)}</h3>
            <p className={styles.text}>{t(`public.features.items.${item.id}.text`)}</p>
            <span className={styles.badge}>{t('public.features.soon')}</span>
          </li>
        ))}
      </ul>
    </Section>
  );
}
