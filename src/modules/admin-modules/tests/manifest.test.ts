import { expect, test } from 'vitest';
import manifest from '../manifest';

test('admin-modules is an admin-only system module with a menu entry', () => {
  expect(manifest.id).toBe('admin-modules');
  expect(manifest.kind).toBe('system');
  expect(manifest.minRole).toBe('admin');
  expect(manifest.routes.map((r) => r.shell)).toEqual(['admin']);
  expect(manifest.menu?.shell).toBe('admin');
  expect(manifest.api.tables).toEqual(['module_state']);
});
