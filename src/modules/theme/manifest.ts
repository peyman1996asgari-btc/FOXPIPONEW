import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'theme',
  kind: 'system',
  version: '0.2.0',
  nameKey: 'theme:name',
  defaultStatus: 'enabled',
  minRole: null,
  routes: [],
  slots: { 'topbar.end': { order: 20, load: () => import('./components/ThemeButton'), compact: 'menu' } },
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
