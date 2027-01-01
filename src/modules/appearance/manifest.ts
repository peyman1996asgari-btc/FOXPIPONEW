import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'appearance',
  kind: 'system',
  version: '0.3.0',
  nameKey: 'appearance:name',
  defaultStatus: 'enabled',
  minRole: 'admin',
  routes: [{ path: '', shell: 'admin', load: () => import('./pages/AppearancePage') }],
  menu: { labelKey: 'appearance:menu', icon: 'sliders', order: 32, shell: 'admin' },
  emits: [],
  listens: [],
  api: { tables: ['site_settings', 'site_social'], rpc: [], functions: [] },
});
