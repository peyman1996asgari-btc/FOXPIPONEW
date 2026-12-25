import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { Section } from './Section';
import styles from './Cards.module.css';

/** The tools of the app, each in its own hue (as on the dashboard). */
const ITEMS: ReadonlyArray<{ id: string; icon: IconName; hue: string }> = [
  { id: 'calculator', icon: 'calculator', hue: 'lab' },
  { id: 'journal', icon: 'book', hue: 'journal' },
  { id: 'paper', icon: 'coins', hue: 'paper' },
  { id: 'sessions', icon: 'clock', hue: 'sessions' },
  { id: 'prices', icon: 'candles', hue: 'prices' },
  { id: 'articles', icon: 'news', hue: 'articles' },
];

export function Features() {
  const { t } = useTranslation('shell');
  return (
    <Section id="features" title={t('public.features.title')} subtitle={t('public.features.subtitle')}>
      <ul className={`${styles.grid} ${styles.three}`}>
        {ITEMS.map((item) => (
          <li key={item.id} className={`${styles.card} ${styles[item.hue]}`}>
            <span className={styles.icon}>
              <Icon name={item.icon} size={24} />
            </span>
            <h3>{t(`public.features.items.${item.id}.title`)}</h3>
            <p className={styles.text}>{t(`public.features.items.${item.id}.text`)}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
