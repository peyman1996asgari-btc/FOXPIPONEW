import { expect, it } from 'vitest';
import manifest from '../manifest';

it('has a valid identity and starts closed', () => {
  expect(manifest.id).toBe('journal');
  expect(manifest.contract).toBe(1);
  expect(manifest.defaultStatus).toBe('disabled');
  expect(manifest.routes.map((r) => r.path)).toEqual(['', 'new', ':id']);
});
