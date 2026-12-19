import { expect, test } from 'vitest';
import manifest from '../manifest';

test('manifest id matches folder and is a system module', () => {
  expect(manifest.id).toBe('theme');
  expect(manifest.kind).toBe('system');
  expect(manifest.slots?.['topbar.end']).toBeDefined();
});
