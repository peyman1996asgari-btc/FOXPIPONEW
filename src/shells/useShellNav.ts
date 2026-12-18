import { useTranslation } from 'react-i18next';
import { useMenu } from '@/core/modules';
import type { NavItem } from '@/shared/layout';

/** Navigation of the app or admin shell: the shell's own home item first, then the entries the modules declare in their manifests. */
export function useShellNav(shell: 'app' | 'admin'): NavItem[] {
  const { t } = useTranslation('shell');
  const entries = useMenu(shell);
  const home: NavItem =
    shell === 'app'
      ? { id: 'home', to: '/app', end: true, icon: 'home', label: t('app.menuItems.home') }
      : { id: 'overview', to: '/admin', end: true, icon: 'dashboard', label: t('admin.menuItems.overview') };
  return [
    home,
    ...entries.map((e) => ({
      id: e.id,
      to: e.to,
      icon: e.icon,
      label: t(e.labelKey),
      badge: e.badge ? t(`status.${e.badge}`, { ns: 'common' }) : undefined,
    })),
  ];
}
