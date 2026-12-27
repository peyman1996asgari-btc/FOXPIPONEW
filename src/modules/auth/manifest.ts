import { defineModule } from '@/core/modules/types';
import { startAuthSync } from './auth.session';

export default defineModule({
  contract: 1,
  id: 'auth',
  kind: 'system',
  version: '0.2.1',
  nameKey: 'auth:name',
  defaultStatus: 'enabled',
  minRole: null,
  routes: [
    { path: 'login', shell: 'auth', load: () => import('./pages/LoginPage') },
    { path: 'register', shell: 'auth', load: () => import('./pages/RegisterPage') },
    { path: 'verify-email', shell: 'auth', load: () => import('./pages/VerifyEmailPage') },
    { path: 'forgot-password', shell: 'auth', load: () => import('./pages/ForgotPasswordPage') },
    { path: 'reset-password', shell: 'auth', load: () => import('./pages/ResetPasswordPage') },
  ],
  slots: { 'topbar.end': { order: 30, load: () => import('./components/SignOutButton'), compact: 'menu' } },
  emits: [],
  listens: [],
  activate: startAuthSync,
  api: { tables: ['user_roles', 'admin_team_restrictions'], rpc: [], functions: [] },
});
