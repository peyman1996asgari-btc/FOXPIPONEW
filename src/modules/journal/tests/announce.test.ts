import { afterEach, expect, it } from 'vitest';
import { bus, clearBusForTests } from '@/core/events/bus';
import { announceCreated } from '../data/announce';

afterEach(clearBusForTests);

it('announces a new entry without its title or text', () => {
  const seen: unknown[] = [];
  bus.on('journal.entry.created', (p) => seen.push(p));
  bus.on('alert.requested', (p) => seen.push(p));
  announceCreated('e1');
  expect(seen).toEqual([
    { entryId: 'e1' },
    {
      messageKey: 'journal:alerts.created',
      severity: 'info',
      sourceModule: 'journal',
      dedupeKey: 'journal.entry:e1',
    },
  ]);
});
