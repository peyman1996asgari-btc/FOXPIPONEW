import { Link, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import foxLogo from '@/shared/brand/logo-hero.png';
import { Slot } from '@/core/modules';
import { Icon } from '@/shared/icons';
import { BrandLogo, Credit, IconTile } from '@/shared/ui';
import styles from './AuthShell.module.css';
import panelStyles from './BrandPanel.module.css';

const ORBIT = ['calculator', 'book', 'coins', 'clock', 'candles'] as const;

/** Auth shell: single-column form card on small screens; from 1024px a brand panel beside a centered 440px form. */
export function AuthShell() {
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
        <div className={panelStyles.stage} aria-hidden="true">
          <img className={panelStyles.fox} data-fox="" src={foxLogo} alt="" width={640} height={640} />
          <div className={panelStyles.orbit}>
            {ORBIT.map((name) => (
              <span key={name} className={panelStyles.moon}>
                <span className={panelStyles.upright}>
                  <IconTile name={name} />
                </span>
              </span>
            ))}
          </div>
        </div>
      </aside>
      <main id="main" className={styles.main}>
        <Link to="/" className={styles.home}>
          <Icon name="arrow-left" size={18} />
          {t('auth.home')}
        </Link>
        <div className={styles.controls}>
          <Slot id="topbar.end" />
        </div>
        <div className={styles.card}>
          <Outlet />
        </div>
        <Credit />
      </main>
    </div>
  );
}
