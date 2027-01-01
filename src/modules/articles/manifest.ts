import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'articles',
  kind: 'feature',
  version: '0.5.0',
  nameKey: 'articles:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [
    { path: '', shell: 'public', minRole: null, load: () => import('./pages/ArticlesPage') },
    { path: ':slug', shell: 'public', minRole: null, load: () => import('./pages/ArticlesPage') },
    { path: '', shell: 'app', load: () => import('./pages/ArticlesPage') },
    { path: ':slug', shell: 'app', load: () => import('./pages/ArticlesPage') },
    { path: '', shell: 'admin', minRole: 'admin', load: () => import('./pages/ArticlesAdminPage') },
  ],
  menu: { labelKey: 'articles:menu', icon: 'news', order: 60, shell: 'app' },
  adminMenu: { labelKey: 'articles:menu', icon: 'news', order: 31, shell: 'admin' },
  slots: {
    'public.bottom': { order: 1, load: () => import('./components/HomeArticles') },
    'app.bottom': { order: 1, load: () => import('./components/HomeArticles') },
  },
  emits: [],
  listens: [],
  api: {
    tables: ['articles'],
    rpc: [
      'articles_stats',
      'articles_toggle_like',
      'articles_comment_list',
      'articles_comment_add',
      'articles_comment_delete',
      'articles_comment_report',
      'articles_comment_queue',
      'articles_comment_approve',
    ],
    functions: [],
  },
});
