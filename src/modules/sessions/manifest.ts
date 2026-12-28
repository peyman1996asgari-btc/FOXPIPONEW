import { defineModule } from '@/core/modules/types';
import { startSessionAlerts } from './activate';

export default defineModule({
  contract: 1,
  id: 'sessions',
  kind: 'feature',
  version: '0.3.0',
  nameKey: 'sessions:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'app', load: () => import('./pages/SessionsPage') }],
  menu: { labelKey: 'sessions:menu', icon: 'clock', order: 40, shell: 'app' },
  widgets: [{ id: 'sessions.clock', size: 'lg', order: 5, load: () => import('./widgets/SessionClock') }],
  slots: { 'settings.sections': { order: 30, load: () => import('./components/SettingsSection') } },
  emits: ['alert.requested'],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
  activate: startSessionAlerts,
});
