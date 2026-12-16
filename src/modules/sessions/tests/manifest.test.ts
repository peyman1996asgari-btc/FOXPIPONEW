import { expect, it } from 'vitest';
import manifest from '../manifest';

it('has a valid identity', () => {
  expect(manifest.id).toBe('sessions');
  expect(manifest.contract).toBe(1);
});
