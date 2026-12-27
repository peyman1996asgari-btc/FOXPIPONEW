import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { Section } from './Section';
import styles from './Cards.module.css';

const ITEMS: ReadonlyArray<{ id: string; icon: IconName }> = [
  { id: 'accuracy', icon: 'target' },
  { id: 'education', icon: 'education' },
  { id: 'risk', icon: 'risk' },
  { id: 'transparency', icon: 'eye' },
];

export function Principles() {
  const { t } = useTranslation('shell');
  return (
    <Section id="principles" title={t('public.principles.title')} subtitle={t('public.principles.subtitle')}>
      <ul className={`${styles.grid} ${styles.four}`}>
        {ITEMS.map((item) => (
          <li key={item.id} data-reveal="" className={styles.card}>
            <span className={styles.icon}>
              <Icon name={item.icon} size={24} />
            </span>
            <h3>{t(`public.principles.items.${item.id}.title`)}</h3>
            <p className={styles.text}>{t(`public.principles.items.${item.id}.text`)}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
