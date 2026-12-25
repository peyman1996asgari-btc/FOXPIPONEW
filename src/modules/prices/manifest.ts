import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'prices',
  kind: 'feature',
  version: '0.1.0',
  nameKey: 'prices:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'app', load: () => import('./pages/PricesPage') }],
  menu: { labelKey: 'prices:menu', icon: 'candles', order: 50, shell: 'app' },
  widgets: [{ id: 'prices.board', size: 'lg', order: 3, load: () => import('./widgets/PriceStrip') }],
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
