import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'articles',
  kind: 'feature',
  version: '0.1.0',
  nameKey: 'articles:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [
    { path: '', shell: 'app', load: () => import('./pages/ArticlesPage') },
    { path: ':slug', shell: 'app', load: () => import('./pages/ArticlesPage') },
    { path: '', shell: 'admin', minRole: 'admin', load: () => import('./pages/ArticlesAdminPage') },
  ],
  menu: { labelKey: 'articles:menu', icon: 'news', order: 60, shell: 'app' },
  widgets: [{ id: 'articles.latest', size: 'md', order: 25, load: () => import('./widgets/LatestArticle') }],
  emits: [],
  listens: [],
  api: { tables: ['articles'], rpc: [], functions: [] },
});
