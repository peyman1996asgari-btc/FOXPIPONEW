import type { ReactNode } from 'react';
import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import foxLogo from '@/shared/brand/logo-hero.png';
import { BrandLogo } from '@/shared/ui';
import styles from './AuthShell.module.css';
import panelStyles from './BrandPanel.module.css';

export interface AuthShellProps {
  controls: ReactNode;
}

/** Auth shell: single-column form card on small screens; from 1024px a brand panel beside a centered 440px form. */
export function AuthShell({ controls }: AuthShellProps) {
  const { t } = useTranslation('shell');
  return (
    <div className={styles.shell}>
      <aside className={styles.brandPanel}>
        <div className={panelStyles.ambient} aria-hidden="true" />
        <Link to="/" className={styles.brandLink}>
          <BrandLogo />
        </Link>
        <h2 className={panelStyles.title}>{t('auth.brandTitle')}</h2>
        <p className={panelStyles.text}>{t('auth.brandText')}</p>
        <img className={panelStyles.fox} src={foxLogo} alt="" width={640} height={640} />
      </aside>
      <main id="main" className={styles.main}>
        <div className={styles.controls}>{controls}</div>
        <div className={styles.card}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
