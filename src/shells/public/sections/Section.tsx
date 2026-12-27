import type { ReactNode } from 'react';
import styles from './Section.module.css';

export interface SectionProps {
  id: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Content section of the public page: max 1200px, heading, optional subtitle. */
export function Section({ id, title, subtitle, children }: SectionProps) {
  const titleId = `${id}-title`;
  return (
    <section id={id} className={styles.section} aria-labelledby={titleId}>
      <div className={styles.inner}>
        <div className={styles.head} data-reveal="">
          <h2 id={titleId}>{title}</h2>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
}
