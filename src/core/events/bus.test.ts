import { afterEach, expect, test, vi } from 'vitest';
import { EVENT_TYPES, isEventType } from '@/contracts/events';
import { bus, clearBusForTests } from './bus';

afterEach(() => {
  clearBusForTests();
  vi.restoreAllMocks();
});

test('a listener receives the typed payload and can be removed', () => {
  const seen: string[] = [];
  const off = bus.on('journal.entry.created', (p) => seen.push(p.entryId));
  bus.emit('journal.entry.created', { entryId: 'a' });
  off();
  bus.emit('journal.entry.created', { entryId: 'b' });
  expect(seen).toEqual(['a']);
});

test('a throwing handler is reported and the others still run', () => {
  const report = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const seen: string[] = [];
  bus.on('session.changed', () => {
    throw new Error('boom');
  });
  bus.on('session.changed', (p) => seen.push(String(p.userId)));
  bus.emit('session.changed', { userId: 'u1' });
  expect(seen).toEqual(['u1']);
  expect(report).toHaveBeenCalledTimes(1);
});

test('the runtime event list matches the contract', () => {
  expect(EVENT_TYPES.sort()).toEqual([
    'alert.requested',
    'journal.entry.created',
    'session.changed',
    'trade.closed',
  ]);
  expect(isEventType('session.changed')).toBe(true);
  expect(isEventType('nope')).toBe(false);
});
