import { describe, expect, test } from 'vitest';
import type { Role } from '@/contracts/roles';
import { resolveAccess } from './access';
import { fixtureModule } from './testFixtures';
import type { ModuleStateRow, ModuleStatus } from './types';

const row = (status: ModuleStatus, extra: Partial<ModuleStateRow> = {}): ModuleStateRow => ({
  moduleId: 'alpha',
  status,
  message: null,
  eta: null,
  ...extra,
});

const feature = fixtureModule('alpha');
const system = fixtureModule('alpha', { kind: 'system' });
const person: Role[] = [];
const admin: Role[] = ['admin'];
const owner: Role[] = ['owner'];

describe('resolveAccess matrix (architecture 9.4)', () => {
  test('an enabled feature is open for everyone', () => {
    for (const roles of [person, admin, owner])
      expect(resolveAccess(feature, row('enabled'), roles)).toEqual({ kind: 'open' });
  });

  test('a disabled or updating feature is blocked for an ordinary person', () => {
    for (const status of ['disabled', 'updating'] as const)
      expect(resolveAccess(feature, row(status), person)).toEqual({
        kind: 'blocked',
        reason: status,
        message: undefined,
        eta: undefined,
      });
  });

  test('admin and owner get a preview of a closed feature', () => {
    for (const roles of [admin, owner])
      for (const status of ['disabled', 'updating'] as const)
        expect(resolveAccess(feature, row(status), roles)).toEqual({ kind: 'preview', reason: status });
  });

  test('the blocked result carries the admin message and the estimated end', () => {
    const message = { fa: 'به‌زودی', en: 'Soon' };
    const access = resolveAccess(feature, row('updating', { message, eta: '2026-12-20T10:00:00Z' }), person);
    expect(access).toMatchObject({
      kind: 'blocked',
      reason: 'updating',
      message,
      eta: '2026-12-20T10:00:00Z',
    });
  });

  test('without a database row the manifest default decides', () => {
    expect(resolveAccess(feature, undefined, person)).toMatchObject({ kind: 'blocked', reason: 'disabled' });
    const enabledByDefault = fixtureModule('alpha', { defaultStatus: 'enabled' });
    expect(resolveAccess(enabledByDefault, undefined, person)).toEqual({ kind: 'open' });
  });

  test('a system module is always open, whatever its row says', () => {
    for (const status of ['enabled', 'disabled', 'updating'] as const)
      expect(resolveAccess(system, row(status), person)).toEqual({ kind: 'open' });
  });
});
