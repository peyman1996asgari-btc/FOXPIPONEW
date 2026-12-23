import { expect, test } from 'vitest';
import manifest from '../manifest';

test('analytics counts through the app.root slot and shows its page only to admins', () => {
  expect(manifest.id).toBe('analytics');
  expect(manifest.kind).toBe('system');
  expect(Object.keys(manifest.slots ?? {})).toEqual(['app.root']);
  expect(manifest.routes.map((r) => `${r.shell}:${r.minRole}`)).toEqual(['admin:admin']);
  expect(manifest.api.tables).toEqual([]);
});
