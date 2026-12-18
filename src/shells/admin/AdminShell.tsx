import type { ReactNode } from 'react';
import { Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { AppFrame } from '@/shared/layout';
import { useShellNav } from '../useShellNav';
import { TopbarEnd } from '../TopbarEnd';

/** Admin shell: like the app shell, sidebar always open from 1024px, drawer navigation and read-oriented layout on phones. */
export function AdminShell({ controls }: { controls: ReactNode }) {
  const { t } = useTranslation('shell');
  const nav = useShellNav('admin');
  return (
    <AppFrame
      variant="admin"
      title={t('admin.title')}
      homeTo="/admin"
      nav={nav}
      topbarEnd={
        <TopbarEnd
          controls={controls}
          notificationsLabel={t('admin.notifications')}
          profileLabel={t('admin.profile')}
        />
      }
      labels={{
        skip: t('admin.skip'),
        primaryNav: t('admin.primaryNav'),
        menu: t('admin.menu'),
        more: t('admin.more'),
        closeMenu: t('admin.closeMenu'),
        collapse: t('admin.collapse'),
        expand: t('admin.expand'),
      }}
    >
      <Outlet />
    </AppFrame>
  );
}
