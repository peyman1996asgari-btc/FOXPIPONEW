import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useMenu, useRegistry } from '@/core/modules';
import { prefetchModule, prefetchWhenIdle } from '@/core/modules/prefetch';
import { hasRole, useSession } from '@/core/session/store';
import type { NavItem } from '@/shared/layout';

/** Navigation of the app or admin shell: the shell's own home item first, then the entries the modules declare in their manifests. */
export function useShellNav(shell: 'app' | 'admin'): NavItem[] {
  const { t } = useTranslation('shell');
  const entries = useMenu(shell);
  const session = useSession();
  const registry = useRegistry();
  // Page code of the open sections is fetched in idle time, so switching between them is immediate.
  const ids = entries.map((e) => e.id).join();
  useEffect(() => prefetchWhenIdle(registry, ids.split(','), shell), [registry, ids, shell]);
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
      warm: () => prefetchModule(registry.byId.get(e.id), shell),
      badge: e.badge ? t(`status.${e.badge}`, { ns: 'common' }) : undefined,
    })),
  ];
}
