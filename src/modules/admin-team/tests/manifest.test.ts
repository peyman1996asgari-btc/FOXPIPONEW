import { expect, test } from 'vitest';
import manifest from '../manifest';

test('admin-team is owner-only, in the route and in the module', () => {
  expect(manifest.id).toBe('admin-team');
  expect(manifest.minRole).toBe('owner');
  expect(manifest.routes.map((r) => `${r.shell}:${r.minRole}`)).toEqual(['admin:owner']);
  expect(manifest.api.rpc).toEqual([
    'admin_team_list',
    'admin_team_set_restricted',
    'admin_team_set_permission',
  ]);
});
