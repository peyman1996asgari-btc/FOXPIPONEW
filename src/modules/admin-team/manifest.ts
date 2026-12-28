import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'admin-team',
  kind: 'system',
  version: '0.2.0',
  nameKey: 'admin-team:name',
  defaultStatus: 'enabled',
  minRole: 'owner',
  routes: [{ path: '', shell: 'admin', load: () => import('./pages/AdminTeamPage'), minRole: 'owner' }],
  menu: { labelKey: 'admin-team:menu', icon: 'users', order: 20, shell: 'admin' },
  emits: [],
  listens: [],
  api: {
    tables: ['admin_team_permissions'],
    rpc: ['admin_team_list', 'admin_team_set_restricted', 'admin_team_set_permission'],
    functions: [],
  },
});
