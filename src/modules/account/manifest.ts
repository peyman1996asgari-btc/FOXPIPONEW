import { defineModule } from '@/core/modules/types';
import { startAccount } from './account.activate';

export default defineModule({
  contract: 1,
  id: 'account',
  kind: 'system',
  version: '0.4.0',
  nameKey: 'account:name',
  defaultStatus: 'enabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'app', load: () => import('./pages/AccountPage') }],
  slots: {
    'settings.sections': { order: 5, load: () => import('./components/AccountSettings') },
    'topbar.end': { order: 40, load: () => import('./components/TopbarAvatar') },
    'home.top': { order: 0, load: () => import('./components/GreetingCard') },
  },
  emits: [],
  listens: ['session.changed'],
  activate: startAccount,
  api: { tables: ['profiles'], rpc: ['account_taken_foxes'], functions: [] },
});
