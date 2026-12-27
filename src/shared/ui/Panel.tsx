import type { ReactNode } from 'react';
import { cx } from './cx';
import styles from './Kit.module.css';

/** A titled block of a page. `tone` picks the module hue used by the title mark. */
export function Panel({
  title,
  actions,
  tone,
  children,
  className,
}: {
  title?: string;
  actions?: ReactNode;
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section data-reveal="" className={cx(styles.panel, tone && styles[`tone-${tone}`], className)}>
      {title ? (
        <header className={styles.panelHead}>
          <h2 className={styles.panelTitle}>{title}</h2>
          {actions}
        </header>
      ) : null}
      {children}
    </section>
  );
}

export type Tone = 'lab' | 'journal' | 'paper' | 'sessions' | 'prices' | 'articles' | 'education' | 'other';
