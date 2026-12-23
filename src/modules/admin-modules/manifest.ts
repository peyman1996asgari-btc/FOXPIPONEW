import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'admin-modules',
  kind: 'system',
  version: '0.1.0',
  nameKey: 'admin-modules:name',
  defaultStatus: 'enabled',
  minRole: 'admin',
  routes: [{ path: '', shell: 'admin', load: () => import('./pages/AdminModulesPage') }],
  menu: { labelKey: 'admin-modules:menu', icon: 'modules', order: 10, shell: 'admin' },
  emits: [],
  listens: [],
  api: { tables: ['module_state'], rpc: [], functions: [] },
});
