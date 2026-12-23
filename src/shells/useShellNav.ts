import { useTranslation } from 'react-i18next';
import { useMenu } from '@/core/modules';
import { hasRole, useSession } from '@/core/session/store';
import type { NavItem } from '@/shared/layout';

/** Navigation of the app or admin shell: the shell's own home item first, then the entries the modules declare in their manifests. */
export function useShellNav(shell: 'app' | 'admin'): NavItem[] {
  const { t } = useTranslation('shell');
  const entries = useMenu(shell);
  const session = useSession();
  const home: NavItem =
    shell === 'app'
      ? { id: 'home', to: '/app', end: true, icon: 'home', label: t('app.menuItems.home') }
      : { id: 'overview', to: '/admin', end: true, icon: 'dashboard', label: t('admin.menuItems.overview') };
  // The way between the two areas: admins see a link to the panel, and the panel links back to the app.
  const crossLink: NavItem[] =
    shell === 'app'
      ? hasRole(session, 'admin')
        ? [{ id: 'to-admin', to: '/admin', icon: 'dashboard', label: t('app.menuItems.admin') }]
        : []
      : [{ id: 'to-app', to: '/app', icon: 'arrow-left', label: t('admin.menuItems.backToApp') }];
  return [
    home,
    ...crossLink,
    ...entries.map((e) => ({
      id: e.id,
      to: e.to,
      icon: e.icon,
      label: t(e.labelKey),
      badge: e.badge ? t(`status.${e.badge}`, { ns: 'common' }) : undefined,
    })),
  ];
}
