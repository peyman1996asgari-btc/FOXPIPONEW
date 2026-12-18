import { afterEach, expect, test } from 'vitest';
import { clearBusForTests, bus } from '@/core/events/bus';
import { getSession, hasRole, resetSessionForTests, rolesOf, writeSession } from './store';
import type { SessionState } from './store';

afterEach(() => {
  resetSessionForTests();
  clearBusForTests();
});

const signedIn = (roles: ('admin' | 'owner')[]): SessionState => ({
  status: 'authenticated',
  user: { id: 'u1', email: 'u@example.test' },
  roles,
});

test('the M2 mock session is an ordinary signed-in person', () => {
  const s = getSession();
  expect(s.status).toBe('authenticated');
  expect(rolesOf(s)).toEqual([]);
});

test('hasRole: user is implicit, owner satisfies admin, anonymous satisfies only public', () => {
  expect(hasRole({ status: 'anonymous' }, null)).toBe(true);
  expect(hasRole({ status: 'anonymous' }, 'user')).toBe(false);
  expect(hasRole({ status: 'loading' }, 'user')).toBe(false);
  expect(hasRole(signedIn([]), 'user')).toBe(true);
  expect(hasRole(signedIn([]), 'admin')).toBe(false);
  expect(hasRole(signedIn(['admin']), 'admin')).toBe(true);
  expect(hasRole(signedIn(['admin']), 'owner')).toBe(false);
  expect(hasRole(signedIn(['owner']), 'admin')).toBe(true);
  expect(hasRole(signedIn(['owner']), 'owner')).toBe(true);
});

test('writing the session emits session.changed with the user id', () => {
  const seen: (string | null)[] = [];
  bus.on('session.changed', (p) => seen.push(p.userId));
  writeSession({ status: 'anonymous' });
  writeSession(signedIn([]));
  expect(seen).toEqual([null, 'u1']);
});
