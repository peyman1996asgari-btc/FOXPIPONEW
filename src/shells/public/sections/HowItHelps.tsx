import { useTranslation } from 'react-i18next';
import { Section } from './Section';
import styles from './Cards.module.css';

const STEPS = ['record', 'review', 'improve'] as const;

export function HowItHelps() {
  const { t } = useTranslation('shell');
  return (
    <Section id="how" title={t('public.how.title')} subtitle={t('public.how.subtitle')}>
      <ol className={`${styles.grid} ${styles.three}`}>
        {STEPS.map((step, index) => (
          <li key={step} data-reveal="" className={styles.card}>
            <span className={styles.number}>{index + 1}</span>
            <h3>{t(`public.how.steps.${step}.title`)}</h3>
            <p className={styles.text}>{t(`public.how.steps.${step}.text`)}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
