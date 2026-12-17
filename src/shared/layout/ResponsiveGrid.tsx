import type { ReactNode } from 'react';
import styles from './ResponsiveGrid.module.css';

/** Page grid: 1, 2, 3, 4 and 4 columns for compact to xlarge. Children are usually WidgetCards. */
export function ResponsiveGrid({ children }: { children: ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}
