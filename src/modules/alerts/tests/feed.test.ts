import { expect, test } from 'vitest';
import type { AlertRow, AnnouncementRow } from '../data/alerts.schemas';
import { buildFeed, unreadCount } from '../lib/feed';

const alert = (id: string, at: string, read: string | null = null): AlertRow => ({
  id,
  severity: 'info',
  message_key: 'x:y',
  params: {},
  created_at: at,
  read_at: read,
});
const ann = (id: string, p: Partial<AnnouncementRow> = {}): AnnouncementRow => ({
  id,
  severity: 'warning',
  title: { fa: 'ع', en: 't' },
  body: { fa: 'م', en: 'b' },
  starts_at: '2026-12-01T00:00:00Z',
  expires_at: null,
  archived_at: null,
  created_at: '2026-12-01T00:00:00Z',
  ...p,
});
const NOW = Date.parse('2026-12-21T12:00:00Z');

test('merges alerts and live announcements, newest first', () => {
  const feed = buildFeed([alert('a', '2026-12-20T00:00:00Z')], [ann('n')], new Set(), NOW);
  expect(feed.map((i) => i.key)).toEqual(['alert:a', 'announcement:n']);
});

test('announcements that are archived, scheduled or ended are not in the feed (admins receive them too)', () => {
  const feed = buildFeed(
    [],
    [
      ann('archived', { archived_at: '2026-12-02T00:00:00Z' }),
      ann('future', { starts_at: '2026-12-25T00:00:00Z' }),
      ann('ended', { expires_at: '2026-12-10T00:00:00Z' }),
      ann('live'),
    ],
    new Set(),
    NOW,
  );
  expect(feed.map((i) => i.id)).toEqual(['live']);
});

test('read state comes from read_at and from the reads table', () => {
  const feed = buildFeed(
    [alert('r', '2026-12-20T00:00:00Z', '2026-12-20T01:00:00Z'), alert('u', '2026-12-19T00:00:00Z')],
    [ann('n')],
    new Set(['n']),
    NOW,
  );
  expect(unreadCount(feed)).toBe(1);
  expect(feed.find((i) => !i.read)?.id).toBe('u');
});
