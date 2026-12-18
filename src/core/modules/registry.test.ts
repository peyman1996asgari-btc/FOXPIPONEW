import { describe, expect, test } from 'vitest';
import {
  RegistryError,
  buildRegistry,
  flattenRoutes,
  registryResult,
  routeUrl,
  tryBuildRegistry,
} from './registry';
import { fixtureModule, registryOf } from './testFixtures';
import type { ModuleManifest } from './types';

const files = (...ms: ModuleManifest[]) =>
  Object.fromEntries(ms.map((m) => [`/src/modules/${m.id}/manifest.ts`, { default: m }]));
const codeOf = (fn: () => unknown): string | undefined => {
  try {
    fn();
  } catch (error) {
    return error instanceof RegistryError ? error.code : 'OTHER';
  }
  return undefined;
};

test('the real module folders build a valid registry', () => {
  expect(registryResult.ok).toBe(true);
});

describe('final URLs (architecture 8.2)', () => {
  test('each shell has its own address shape', () => {
    expect(routeUrl('journal', 'app', '')).toBe('/app/journal');
    expect(routeUrl('journal', 'app', 'new')).toBe('/app/journal/new');
    expect(routeUrl('admin-modules', 'admin', '')).toBe('/admin/admin-modules');
    expect(routeUrl('auth', 'auth', 'login')).toBe('/auth/login');
    expect(routeUrl('news', 'public', 'latest')).toBe('/news/latest');
  });

  test('flattenRoutes gives relative paths for the shell routes', () => {
    const flat = flattenRoutes(registryOf(fixtureModule('alpha')));
    expect(flat.map((r) => [r.url, r.relativePath])).toEqual([
      ['/app/alpha', 'alpha'],
      ['/app/alpha/new', 'alpha/new'],
      ['/admin/alpha', 'alpha'],
    ]);
  });
});

describe('startup errors name the module and the problem', () => {
  const cases: [string, Partial<ModuleManifest>][] = [
    ['UNSUPPORTED_CONTRACT', { contract: 2 as unknown as 1 }],
    ['INVALID_KIND', { kind: 'other' as unknown as 'feature' }],
    ['INVALID_VERSION', { version: '1.0' }],
    ['INVALID_NAME_KEY', { nameKey: 'wrong' }],
    ['UNKNOWN_EVENT', { emits: ['made.up.event' as never] }],
  ];
  test.each(cases)('%s', (code, extra) => {
    expect(codeOf(() => buildRegistry(files(fixtureModule('alpha', extra))))).toBe(code);
  });

  test('id different from the folder name', () => {
    const wrong = { '/src/modules/folder/manifest.ts': { default: fixtureModule('alpha') } };
    expect(codeOf(() => buildRegistry(wrong))).toBe('ID_MISMATCH');
  });

  test('invalid id', () => {
    const bad = fixtureModule('Bad_Id');
    expect(codeOf(() => buildRegistry(files(bad)))).toBe('INVALID_ID');
  });

  test('only the auth module may add auth routes', () => {
    const intruder = fixtureModule('alpha', {
      routes: [{ shell: 'auth', path: 'login', load: () => Promise.resolve({ default: () => null }) }],
    });
    expect(codeOf(() => buildRegistry(files(intruder)))).toBe('AUTH_SHELL_RESERVED');
    const auth = fixtureModule('auth', { kind: 'system', routes: intruder.routes });
    expect(codeOf(() => buildRegistry(files(auth)))).toBeUndefined();
  });

  test('an id that is a shell name cannot own a public path', () => {
    const load = () => Promise.resolve({ default: () => null });
    const m = fixtureModule('app', { routes: [{ shell: 'public', path: '', load }] });
    expect(codeOf(() => buildRegistry(files(m)))).toBe('RESERVED_PATH');
  });

  test('a route path must be relative and clean', () => {
    const load = () => Promise.resolve({ default: () => null });
    for (const path of ['/abs', '../up', 'a//b', 'a b'])
      expect(
        codeOf(() =>
          buildRegistry(files(fixtureModule('alpha', { routes: [{ shell: 'app', path, load }] }))),
        ),
      ).toBe('INVALID_ROUTE_PATH');
  });

  test('a duplicate final URL is a startup error, also when only parameter names differ', () => {
    const load = () => Promise.resolve({ default: () => null });
    const twice = fixtureModule('alpha', {
      routes: [
        { shell: 'app', path: ':id', load },
        { shell: 'app', path: ':entryId', load },
      ],
    });
    expect(codeOf(() => buildRegistry(files(twice)))).toBe('DUPLICATE_URL');
  });

  test('tryBuildRegistry returns the error instead of throwing', () => {
    const result = tryBuildRegistry(files(fixtureModule('alpha', { version: 'x' })));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.moduleId).toBe('alpha');
  });
});
