import type { ReactNode } from 'react';
import { cx } from '@/shared/ui/cx';
import styles from './PageLayout.module.css';

export interface PageLayoutProps {
  title: string;
  actions?: ReactNode;
  /** Optional side panel. It sits beside the content from the large size class and below it otherwise. */
  aside?: ReactNode;
  /** text: centered, max 1280px (text pages and forms). full: dashboards use the whole width. */
  width?: 'text' | 'full';
  children: ReactNode;
}

export function PageLayout({ title, actions, aside, width = 'text', children }: PageLayoutProps) {
  return (
    <div className={cx(styles.page, width === 'text' && styles.text, aside ? styles.withAside : null)}>
      <div className={styles.header}>
        <h1>{title}</h1>
        {actions ? <div>{actions}</div> : null}
      </div>
      <div className={styles.content}>{children}</div>
      {aside ? <aside className={styles.aside}>{aside}</aside> : null}
    </div>
  );
}
