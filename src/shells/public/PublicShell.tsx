import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import { PublicFooter } from './PublicFooter';
import { PublicHeader } from './PublicHeader';
import styles from './PublicShell.module.css';

export interface PublicShellProps {
  /** Language and theme buttons (the topbar.end slot). */
  controls: ReactNode;
}

/** Public shell: 64px header, page content (max 1200px sections) and footer. */
export function PublicShell({ controls }: PublicShellProps) {
  return (
    <div className={styles.shell}>
      <PublicHeader controls={controls} />
      <main id="main" className={styles.main}>
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
