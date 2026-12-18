import { describe, expect, test } from 'vitest';
import type { Role } from '@/contracts/roles';
import type { SessionState } from '@/core/session/store';
import { effectiveMinRole, homeWidgetsFor, menuFor, slotEntriesFor } from './selectors';
import type { AccessContext } from './selectors';
import { fixtureModule, registryOf } from './testFixtures';
import type { ModuleStateRow, ModuleStatus } from './types';

const session = (roles: Role[]): SessionState => ({
  status: 'authenticated',
  user: { id: 'u1', email: 'u@example.test' },
  roles,
});
const rowsOf = (status: ModuleStatus): ReadonlyMap<string, ModuleStateRow> =>
  new Map([['alpha', { moduleId: 'alpha', status, message: null, eta: null }]]);
const ctx = (status: ModuleStatus, roles: Role[]): AccessContext => ({
  rows: rowsOf(status),
  session: session(roles),
});

const registry = registryOf(
  fixtureModule('alpha', {
    slots: { 'home.top': { order: 1, load: () => Promise.resolve({ default: () => null }) } },
  }),
);

describe('menu per status (table 9.1)', () => {
  test('person: enabled normal, updating with badge, disabled hidden', () => {
    expect(menuFor(registry, 'app', ctx('enabled', []))).toMatchObject([
      { id: 'alpha', to: '/app/alpha', badge: undefined },
    ]);
    expect(menuFor(registry, 'app', ctx('updating', []))).toMatchObject([{ id: 'alpha', badge: 'updating' }]);
    expect(menuFor(registry, 'app', ctx('disabled', []))).toEqual([]);
  });

  test('admin: always shown, badge when not enabled', () => {
    expect(menuFor(registry, 'app', ctx('enabled', ['admin']))[0]?.badge).toBeUndefined();
    expect(menuFor(registry, 'app', ctx('updating', ['admin']))[0]?.badge).toBe('updating');
    expect(menuFor(registry, 'app', ctx('disabled', ['admin']))[0]?.badge).toBe('disabled');
  });

  test('changing the status in memory changes the menu at once', () => {
    const before = menuFor(registry, 'app', ctx('disabled', []));
    const after = menuFor(registry, 'app', ctx('enabled', []));
    expect([before.length, after.length]).toEqual([0, 1]);
  });

  test('items are sorted by order, then id', () => {
    const r = registryOf(
      fixtureModule('zulu', {
        menu: { labelKey: 'zulu:menu', icon: 'book', order: 5, shell: 'app' },
        defaultStatus: 'enabled',
      }),
      fixtureModule('alpha', {
        menu: { labelKey: 'alpha:menu', icon: 'book', order: 5, shell: 'app' },
        defaultStatus: 'enabled',
      }),
      fixtureModule('mid', {
        menu: { labelKey: 'mid:menu', icon: 'book', order: 1, shell: 'app' },
        defaultStatus: 'enabled',
      }),
    );
    expect(menuFor(r, 'app', { rows: new Map(), session: session([]) }).map((e) => e.id)).toEqual([
      'mid',
      'alpha',
      'zulu',
    ]);
  });

  test('a module is not listed in a shell it did not ask for', () => {
    expect(menuFor(registry, 'admin', ctx('enabled', ['admin']))).toEqual([]);
  });

  test('an anonymous person sees no menu entry that needs a role', () => {
    const anonymous: AccessContext = { rows: rowsOf('enabled'), session: { status: 'anonymous' } };
    expect(menuFor(registry, 'app', anonymous)).toEqual([]);
  });
});

describe('home widgets per status (table 9.1)', () => {
  test('person: enabled real card, updating replacement card, disabled nothing', () => {
    expect(homeWidgetsFor(registry, ctx('enabled', [])).map((w) => w.kind)).toEqual(['widget']);
    expect(homeWidgetsFor(registry, ctx('updating', [])).map((w) => w.kind)).toEqual(['updating']);
    expect(homeWidgetsFor(registry, ctx('disabled', []))).toEqual([]);
  });

  test('admin always gets the real card to preview', () => {
    for (const status of ['enabled', 'updating', 'disabled'] as const)
      expect(homeWidgetsFor(registry, ctx(status, ['admin'])).map((w) => w.kind)).toEqual(['widget']);
  });

  test('widgets are sorted by order', () => {
    const load = () => Promise.resolve({ default: () => null });
    const r = registryOf(
      fixtureModule('alpha', {
        defaultStatus: 'enabled',
        widgets: [{ id: 'alpha.b', size: 'sm', order: 30, load }],
      }),
      fixtureModule('beta', {
        defaultStatus: 'enabled',
        widgets: [{ id: 'beta.a', size: 'lg', order: 10, load }],
      }),
    );
    expect(homeWidgetsFor(r, { rows: new Map(), session: session([]) }).map((w) => w.key)).toEqual([
      'beta.a',
      'alpha.b',
    ]);
  });
});

describe('slots', () => {
  test('a blocked module puts nothing into a slot; open and preview do', () => {
    expect(slotEntriesFor(registry, 'home.top', ctx('disabled', []))).toEqual([]);
    expect(slotEntriesFor(registry, 'home.top', ctx('updating', []))).toEqual([]);
    expect(slotEntriesFor(registry, 'home.top', ctx('enabled', []))).toHaveLength(1);
    expect(slotEntriesFor(registry, 'home.top', ctx('disabled', ['owner']))).toHaveLength(1);
  });
});

describe('effectiveMinRole', () => {
  test('the admin shell never needs less than admin', () => {
    const open = fixtureModule('alpha', { minRole: null });
    expect(effectiveMinRole(open, 'app')).toBeNull();
    expect(effectiveMinRole(open, 'admin')).toBe('admin');
    expect(effectiveMinRole(fixtureModule('alpha', { minRole: 'user' }), 'admin')).toBe('admin');
    expect(effectiveMinRole(fixtureModule('alpha', { minRole: 'owner' }), 'admin')).toBe('owner');
  });

  test('a route may override the module role', () => {
    const m = fixtureModule('alpha', { minRole: 'user' });
    expect(
      effectiveMinRole(m, 'app', { shell: 'app', path: '', load: m.routes[0]!.load, minRole: null }),
    ).toBeNull();
  });
});
