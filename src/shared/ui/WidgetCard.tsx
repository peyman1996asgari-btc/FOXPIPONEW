import type { ReactNode } from 'react';
import { cx } from './cx';
import styles from './WidgetCard.module.css';

export interface WidgetCardProps {
  title: string;
  /** sm = one column, md = two columns, lg = the whole row. */
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  className?: string;
}

export function WidgetCard({ title, size = 'sm', children, className }: WidgetCardProps) {
  return (
    <section data-reveal="" className={cx(styles.card, size !== 'sm' && styles[size], className)}>
      <div className={styles.header}>
        <h3 className={styles.title}>{title}</h3>
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
