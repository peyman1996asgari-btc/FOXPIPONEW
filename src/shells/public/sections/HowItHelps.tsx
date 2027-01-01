import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import type { IconName } from '@/shared/icons';
import { Section } from './Section';
import styles from './HowItHelps.module.css';

const STEPS: ReadonlyArray<{ id: string; icon: IconName }> = [
  { id: 'record', icon: 'book' },
  { id: 'review', icon: 'candles' },
  { id: 'improve', icon: 'target' },
];

/** The way of working drawn as a road: each step arrives after the one before it. */
export function HowItHelps() {
  const { t } = useTranslation('shell');
  return (
    <Section id="how" title={t('public.how.title')} subtitle={t('public.how.subtitle')}>
      <ol className={styles.road}>
        {STEPS.map((step, index) => (
          <li key={step.id} data-reveal="" className={styles.step}>
            <span className={styles.node}>
              <Icon name={step.icon} />
              <span className={styles.number}>
                {(index + 1).toLocaleString(t('public.how.numberLocale'))}
              </span>
            </span>
            <div className={styles.card}>
              <h3>{t(`public.how.steps.${step.id}.title`)}</h3>
              <p className={styles.text}>{t(`public.how.steps.${step.id}.text`)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}
