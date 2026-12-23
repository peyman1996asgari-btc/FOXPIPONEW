import type { AlertRow, AnnouncementRow, Severity } from '../data/alerts.schemas';

export interface FeedItem {
  /** Unique across kinds, for React keys. */
  key: string;
  kind: 'alert' | 'announcement';
  id: string;
  severity: Severity;
  createdAt: string;
  read: boolean;
  alert?: AlertRow;
  announcement?: AnnouncementRow;
}

const isLive = (a: AnnouncementRow, now: number): boolean =>
  a.archived_at === null &&
  new Date(a.starts_at).getTime() <= now &&
  (a.expires_at === null || new Date(a.expires_at).getTime() > now);

/** One list, newest first, of personal alerts and the announcements that are live now (admins also receive scheduled and archived rows; those are not part of this feed). */
export function buildFeed(
  alerts: AlertRow[],
  announcements: AnnouncementRow[],
  readAnnouncementIds: ReadonlySet<string>,
  now: number = Date.now(),
): FeedItem[] {
  const items: FeedItem[] = [
    ...alerts.map<FeedItem>((a) => ({
      key: `alert:${a.id}`,
      kind: 'alert',
      id: a.id,
      severity: a.severity,
      createdAt: a.created_at,
      read: a.read_at !== null,
      alert: a,
    })),
    ...announcements
      .filter((a) => isLive(a, now))
      .map<FeedItem>((a) => ({
        key: `announcement:${a.id}`,
        kind: 'announcement',
        id: a.id,
        severity: a.severity,
        createdAt: a.starts_at,
        read: readAnnouncementIds.has(a.id),
        announcement: a,
      })),
  ];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.key.localeCompare(b.key));
}

export const unreadCount = (items: FeedItem[]): number => items.filter((i) => !i.read).length;
