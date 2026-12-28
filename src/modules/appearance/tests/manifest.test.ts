import { expect, it } from 'vitest';
import manifest from '../manifest';

it('is an admin page only', () => {
  expect(manifest.id).toBe('appearance');
  expect(manifest.routes.every((r) => r.shell === 'admin')).toBe(true);
});
