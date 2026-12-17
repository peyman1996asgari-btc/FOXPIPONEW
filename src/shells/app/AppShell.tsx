import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AppFrame } from '@/shared/layout';
import type { NavItem } from '@/shared/layout';
import { APP_MENU } from '../mockMenu';
import { TopbarEnd } from '../TopbarEnd';

/** App shell (dashboard and modules): collapsible sidebar, 72px rail on tablets, bottom navigation on phones. */
export function AppShell({ controls }: { controls: ReactNode }) {
  const { t } = useTranslation('shell');
  const nav: NavItem[] = APP_MENU.map((item) => ({
    id: item.id,
    to: item.path,
    end: item.end,
    icon: item.icon,
    label: t(`app.menuItems.${item.id}`),
  }));
  return (
    <AppFrame
      variant="app"
      title={t('app.title')}
      homeTo="/app"
      nav={nav}
      topbarEnd={
        <TopbarEnd
          controls={controls}
          notificationsLabel={t('app.notifications')}
          profileLabel={t('app.profile')}
        />
      }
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
    </AppFrame>
  );
}
