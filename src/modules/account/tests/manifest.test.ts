import { expect, test } from 'vitest';
import manifest from '../manifest';

test('account is a system module with the page, the top-bar avatar and the summary widget', () => {
  expect(manifest.id).toBe('account');
  expect(manifest.kind).toBe('system');
  expect(manifest.routes.map((r) => r.shell)).toEqual(['app']);
  expect(manifest.widgets?.map((w) => w.id)).toEqual(['account.summary']);
  expect(Object.keys(manifest.slots ?? {})).toEqual(['settings.sections', 'topbar.end', 'home.top']);
  expect(manifest.api.tables).toEqual(['profiles']);
});
