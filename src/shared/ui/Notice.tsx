import type { ReactNode } from 'react';
import { cx } from './cx';
import styles from './Kit.module.css';

/** An inline message. "danger" is announced at once; the others politely. */
export function Notice({
  tone = 'info',
  children,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success';
  children: ReactNode;
}) {
  return (
    <p className={cx(styles.notice, styles[tone])} role={tone === 'danger' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}
