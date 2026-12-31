import { Outlet } from 'react-router';
import { Slot } from '@/core/modules';
import { PublicFooter } from './PublicFooter';
import { PublicHeader } from './PublicHeader';
import styles from './PublicShell.module.css';

/** Public shell: 64px header, page content (max 1200px sections) and footer. */
export function PublicShell() {
  return (
    <div className={styles.shell}>
      <PublicHeader />
      <main id="main" className={styles.main}>
        <Outlet />
        <div className={styles.bottom}>
          <Slot id="public.bottom" />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
