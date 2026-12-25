import { expect, it } from 'vitest';
import manifest from '../manifest';

it('has a valid identity', () => {
  expect(manifest.id).toBe('banners');
  expect(manifest.slots?.['home.top']).toBeDefined();
});
