import { describe, expect, test } from 'vitest';
import { safeNext } from '../lib/safeNext';

describe('safeNext (architecture 12.2)', () => {
  test.each(['/app', '/app/journal', '/app/journal/new?x=1', '/admin', '/admin/admin-modules', '/app#top'])(
    'accepts %s',
    (path) => {
      expect(safeNext(path)).toBe(path);
    },
  );

  test.each([
    ['nothing', null],
    ['empty', ''],
    ['another site with //', '//evil.example/app'],
    ['full address', 'https://evil.example/app'],
    ['javascript address', 'javascript:alert(1)'],
    ['backslash trick', '/app\\..\\evil'],
    ['colon after the area', '/app/x:y'],
    ['outside the allowed areas', '/auth/login'],
    ['look-alike area', '/application'],
    ['relative path', 'app/journal'],
    ['line break', '/app\n/evil'],
    ['encoded slashes are not decoded here', '%2F%2Fevil.example'],
  ])('rejects %s', (_name, value) => {
    expect(safeNext(value as string | null)).toBe('/app');
  });
});
