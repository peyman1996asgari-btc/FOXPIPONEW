import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'banners',
  kind: 'feature',
  version: '0.2.0',
  nameKey: 'banners:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'admin', minRole: 'admin', load: () => import('./pages/BannersAdminPage') }],
  adminMenu: { labelKey: 'banners:menu', icon: 'megaphone', order: 30, shell: 'admin' },
  slots: {
    'public.top': { order: 1, load: () => import('./components/HeroBanner') },
    'home.top': { order: 1, load: () => import('./components/HeroBanner') },
  },
  emits: [],
  listens: [],
  api: { tables: ['banners'], rpc: [], functions: [] },
});
