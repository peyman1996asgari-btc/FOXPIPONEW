import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'analytics',
  kind: 'system',
  version: '0.1.0',
  nameKey: 'analytics:name',
  defaultStatus: 'enabled',
  minRole: null,
  routes: [{ path: '', shell: 'admin', load: () => import('./pages/AnalyticsPage'), minRole: 'admin' }],
  menu: { labelKey: 'analytics:menu', icon: 'chart', order: 30, shell: 'admin' },
  slots: { 'app.root': { order: 10, load: () => import('./components/PageViewTracker') } },
  emits: [],
  listens: [],
  api: {
    tables: [],
    rpc: ['analytics_summary', 'analytics_track_view', 'analytics_note_session'],
    functions: [],
  },
});
