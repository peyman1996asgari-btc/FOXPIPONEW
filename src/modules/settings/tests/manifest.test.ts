import { expect, it } from 'vitest';
import manifest from '../manifest';

it('is a system module with its own menu entry', () => {
  expect(manifest.id).toBe('settings');
  expect(manifest.kind).toBe('system');
  expect(manifest.menu?.shell).toBe('app');
});
