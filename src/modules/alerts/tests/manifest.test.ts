import { expect, test } from 'vitest';
import manifest from '../manifest';

test('alerts is a system module with the bell, the settings card, the widget and both pages', () => {
  expect(manifest.id).toBe('alerts');
  expect(manifest.kind).toBe('system');
  expect(manifest.listens).toContain('alert.requested');
  expect(Object.keys(manifest.slots ?? {}).sort()).toEqual(['settings.sections', 'topbar.end']);
  expect(manifest.widgets?.map((w) => w.id)).toEqual(['alerts.list']);
  expect(manifest.routes.map((r) => `${r.shell}:${r.minRole ?? '-'}`)).toEqual(['app:-', 'admin:admin']);
});
