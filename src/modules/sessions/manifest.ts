import { defineModule } from '@/core/modules/types';
import { startSessionAlerts } from './activate';

export default defineModule({
  contract: 1,
  id: 'sessions',
  kind: 'feature',
  version: '0.5.0',
  nameKey: 'sessions:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [
    { path: '', shell: 'app', load: () => import('./pages/SessionsPage') },
    { path: '', shell: 'admin', minRole: 'admin', load: () => import('./pages/SessionsAdminPage') },
  ],
  menu: { labelKey: 'sessions:menu', icon: 'clock', order: 40, shell: 'app' },
  adminMenu: { labelKey: 'sessions:admin.menu', icon: 'clock', order: 33, shell: 'admin' },
  widgets: [{ id: 'sessions.clock', size: 'lg', order: 5, load: () => import('./widgets/SessionClock') }],
  slots: {
    'settings.sections': { order: 30, load: () => import('./components/SettingsSection') },
    'topbar.end': { order: 5, load: () => import('./components/TopbarNews') },
    'home.board': { order: 10, load: () => import('./components/MarketBoard') },
    'public.boards': { order: 10, load: () => import('./components/MarketBoard') },
  },
  emits: ['alert.requested'],
  listens: [],
  activate: startSessionAlerts,
  api: { tables: ['econ_config', 'econ_events'], rpc: ['econ_refresh_now'], functions: [] },
});
