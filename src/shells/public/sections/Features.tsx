import { useTranslation } from 'react-i18next';
import { IconTile } from '@/shared/ui';
import type { IconName } from '@/shared/icons';
import { useSiteSettings } from '@/core/site/settings';
import type { ToolId } from '@/core/site/config';
import { Section } from './Section';
import styles from './Cards.module.css';

/** The tools of the app; each tile takes its hue from its icon, as everywhere else. */
const ITEMS: ReadonlyArray<{ id: ToolId; icon: IconName }> = [
  { id: 'calculator', icon: 'calculator' },
  { id: 'journal', icon: 'book' },
  { id: 'paper', icon: 'coins' },
  { id: 'sessions', icon: 'clock' },
  { id: 'prices', icon: 'candles' },
  { id: 'articles', icon: 'news' },
];

export function Features() {
  const { t, i18n } = useTranslation('shell');
  const { config } = useSiteSettings();
  const lang = i18n.language.startsWith('en') ? 'en' : 'fa';
  return (
    <Section id="features" title={t('public.features.title')} subtitle={t('public.features.subtitle')}>
      <ul className={`${styles.grid} ${styles.three}`}>
        {ITEMS.map((item) => (
          <li key={item.id} data-reveal="" className={styles.card}>
            <IconTile name={item.icon} size="lg" />
            <h3>{config.tools[item.id]?.[lang] || t(`public.features.items.${item.id}.title`)}</h3>
            <p className={styles.text}>{t(`public.features.items.${item.id}.text`)}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
