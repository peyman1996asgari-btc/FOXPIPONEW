import { expect, test } from 'vitest';
import manifest from '../manifest';

test('manifest id matches folder; auth is a system module that owns the auth routes', () => {
  expect(manifest.id).toBe('auth');
  expect(manifest.kind).toBe('system');
  expect(manifest.routes.map((r) => `${r.shell}:${r.path}`)).toEqual([
    'auth:login',
    'auth:register',
    'auth:verify-email',
    'auth:forgot-password',
    'auth:reset-password',
  ]);
  expect(manifest.api.tables).toEqual(['user_roles', 'admin_team_restrictions']);
  expect(manifest.activate).toBeTypeOf('function');
});
