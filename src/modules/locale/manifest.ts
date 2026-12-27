import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'locale',
  kind: 'system',
  version: '0.1.1',
  nameKey: 'locale:name',
  defaultStatus: 'enabled',
  minRole: null,
  routes: [],
  slots: { 'topbar.end': { order: 10, load: () => import('./components/LanguageButton'), compact: 'menu' } },
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
