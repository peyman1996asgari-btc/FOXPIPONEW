import type { IconName } from '@/shared/icons';

/** Mock menus for M1. From M2 the menus are built from the module manifests. */
export interface MockMenuItem {
  id: string;
  path: string;
  icon: IconName;
  end?: boolean;
}

export const APP_MENU: MockMenuItem[] = [
  { id: 'home', path: '/app', icon: 'home', end: true },
  { id: 'journal', path: '/app/journal', icon: 'book' },
  { id: 'education', path: '/app/education', icon: 'education' },
  { id: 'tools', path: '/app/tools', icon: 'tools' },
  { id: 'settings', path: '/app/settings', icon: 'settings' },
];

export const ADMIN_MENU: MockMenuItem[] = [
  { id: 'overview', path: '/admin', icon: 'dashboard', end: true },
  { id: 'modules', path: '/admin/modules', icon: 'modules' },
  { id: 'users', path: '/admin/users', icon: 'users' },
  { id: 'audit', path: '/admin/audit', icon: 'audit' },
];
