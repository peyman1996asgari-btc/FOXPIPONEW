import { cx } from './cx';
import styles from './Kit.module.css';

export interface StatItem {
  key: string;
  label: string;
  value: string;
  tone?: 'good' | 'bad' | 'gold';
}

/** A row of figures with their names. Numbers are always laid out left to right. */
export function Stats({ items }: { items: StatItem[] }) {
  return (
    <dl className={styles.stats}>
      {items.map((s) => (
        <div key={s.key} className={styles.stat}>
          <dt>{s.label}</dt>
          <dd className={cx(s.tone && styles[s.tone])}>
            <bdi dir="ltr">{s.value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}
