import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Slot } from '@/core/modules';
import { AppFrame } from '@/shared/layout';
import { useSiteSettings } from '@/core/site/settings';
import { SocialLinks } from '../SocialLinks';
import styles from './AppShell.module.css';
import { useShellNav } from '../useShellNav';
import { TopbarEnd } from '../TopbarEnd';

/** App shell (dashboard and modules): collapsible sidebar, 72px rail on tablets, bottom navigation on phones. */
export function AppShell() {
  const { t } = useTranslation('shell');
  const nav = useShellNav('app');
  const { config } = useSiteSettings();
  return (
    <AppFrame
      variant="app"
      title={t('app.title')}
      homeTo="/app"
      nav={nav}
      iconLook={config.menuLook}
      topbarEnd={<TopbarEnd />}
      labels={{
        skip: t('app.skip'),
        primaryNav: t('app.primaryNav'),
        menu: t('app.menu'),
        more: t('app.more'),
        closeMenu: t('app.closeMenu'),
        collapse: t('app.collapse'),
        expand: t('app.expand'),
      }}
    >
      <Outlet />
      <div className={styles.bottom}>
        <Slot id="app.bottom" />
        <SocialLinks />
      </div>
    </AppFrame>
  );
}
