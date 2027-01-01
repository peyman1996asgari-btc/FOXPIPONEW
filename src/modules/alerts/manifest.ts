import { defineModule } from '@/core/modules/types';
import { startAlerts } from './alerts.activate';

export default defineModule({
  contract: 1,
  id: 'alerts',
  kind: 'system',
  version: '0.3.0',
  nameKey: 'alerts:name',
  defaultStatus: 'enabled',
  minRole: 'user',
  routes: [
    { path: '', shell: 'app', load: () => import('./pages/AlertsPage') },
    { path: '', shell: 'admin', load: () => import('./pages/AnnouncementsAdminPage'), minRole: 'admin' },
  ],
  menu: { labelKey: 'alerts:menu', icon: 'bell', order: 40, shell: 'app' },
  widgets: [{ id: 'alerts.list', size: 'md', order: 20, load: () => import('./widgets/AlertsListWidget') }],
  slots: {
    'topbar.end': { order: 10, load: () => import('./components/BellButton') },
    'settings.sections': { order: 20, load: () => import('./components/AlertSettingsCard') },
  },
  emits: [],
  listens: ['alert.requested', 'session.changed'],
  activate: startAlerts,
  api: {
    tables: [
      'system_alerts',
      'alerts_announcements',
      'alerts_announcement_reads',
      'profiles',
      'push_settings',
      'push_subscriptions',
    ],
    rpc: ['set_preference', 'push_subscribe'],
    functions: ['push-send'],
  },
});
