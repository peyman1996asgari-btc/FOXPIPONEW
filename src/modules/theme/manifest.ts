import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'theme',
  kind: 'system',
  version: '0.1.0',
  nameKey: 'theme:name',
  defaultStatus: 'enabled',
  minRole: null,
  routes: [],
  slots: { 'topbar.end': { order: 20, load: () => import('./components/ThemeButton') } },
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
