import { useTranslation } from 'react-i18next';
import { Section } from './Section';
import styles from './ProductPreview.module.css';

/** Session hours in Tehran time during the northern winter; a start after the end wraps past midnight. */
const DAY = [
  { id: 'sydney', from: 0.5, to: 9.5 },
  { id: 'tokyo', from: 3.5, to: 12.5 },
  { id: 'frankfurt', from: 10.5, to: 19.5 },
  { id: 'london', from: 11.5, to: 20.5 },
  { id: 'newyork', from: 16.5, to: 1.5 },
] as const;

const bars = (from: number, to: number) =>
  from < to
    ? [[from, to]]
    : [
        [from, 24],
        [0, to],
      ];

/** One market day as a picture of the real session hours; nothing live and nothing invented. */
export function ProductPreview() {
  const { t } = useTranslation('shell');
  return (
    <Section id="preview" title={t('public.preview.title')} subtitle={t('public.preview.text')}>
      <ul className={styles.day}>
        {DAY.map((s) => (
          <li key={s.id} className={`${styles.row} ${styles[s.id]}`}>
            <span className={styles.name}>{t(`public.preview.sessions.${s.id}`)}</span>
            <span className={styles.track} dir="ltr" aria-hidden="true">
              {bars(s.from, s.to).map(([a, b]) => (
                <span
                  key={a}
                  className={styles.bar}
                  style={{
                    insetInlineStart: `${(a! / 24) * 100}%`,
                    inlineSize: `${((b! - a!) / 24) * 100}%`,
                  }}
                />
              ))}
            </span>
          </li>
        ))}
      </ul>
      <p className={styles.caption}>{t('public.preview.caption')}</p>
    </Section>
  );
}
