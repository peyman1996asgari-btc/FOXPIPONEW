import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'settings',
  kind: 'system',
  version: '0.1.0',
  nameKey: 'settings:name',
  defaultStatus: 'enabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'app', load: () => import('./pages/SettingsPage') }],
  menu: { labelKey: 'settings:menu', icon: 'settings', order: 95, shell: 'app' },
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
