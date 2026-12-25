import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'banners',
  kind: 'feature',
  version: '0.1.0',
  nameKey: 'banners:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [],
  slots: { 'home.top': { order: 1, load: () => import('./components/HeroBanner') } },
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
