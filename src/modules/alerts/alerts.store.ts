import { useSyncExternalStore } from 'react';
import { getSession } from '@/core/session/store';
import { reportError } from '@/core/errors/report';
import {
  listAlerts,
  listAnnouncements,
  listReadAnnouncementIds,
  loadAlertPrefs,
  markAlertsRead,
  markAnnouncementsRead,
  saveAlertPrefs,
} from './data/alerts.repository';
import { DEFAULT_ALERT_PREFS, soundFor } from './data/alerts.schemas';
import type { AlertPrefs } from './data/alerts.schemas';
import { buildFeed, unreadCount } from './lib/feed';
import type { FeedItem } from './lib/feed';
import { playChime, shouldPlay } from './lib/sound';

export type FeedPhase = 'idle' | 'loading' | 'ready' | 'failed';

export interface AlertsState {
  phase: FeedPhase;
  items: FeedItem[];
  unread: number;
  prefs: AlertPrefs;
  /** True after the first successful load; used to stay silent about what was already there. */
  loadedOnce: boolean;
}

const initial = (): AlertsState => ({
  phase: 'idle',
  items: [],
  unread: 0,
  prefs: DEFAULT_ALERT_PREFS,
  loadedOnce: false,
});

let state: AlertsState = initial();
let userId: string | null = null;
let known = new Set<string>();
let inflight: Promise<void> | null = null;
let loadedAt = 0;
const listeners = new Set<() => void>();

const publish = (next: Partial<AlertsState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const getAlertsState = (): AlertsState => state;
export const useAlertsState = (): AlertsState =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    getAlertsState,
    getAlertsState,
  );

/** Forget everything (sign-out or another person signs in). */
export function resetAlerts(): void {
  userId = null;
  known = new Set();
  inflight = null;
  loadedAt = 0;
  state = initial();
  listeners.forEach((l) => l());
}

/** Loads alerts, announcements, read marks and settings. One request at a time; a second call shares it. */
export function refreshAlerts(): Promise<void> {
  const session = getSession();
  if (session.status !== 'authenticated') return Promise.resolve();
  if (userId !== session.user.id) {
    resetAlerts();
    userId = session.user.id;
  }
  if (inflight) return inflight;
  const me = session.user.id;
  if (!state.loadedOnce) publish({ phase: 'loading' });
  inflight = (async () => {
    try {
      const [alerts, announcements, reads, prefs] = await Promise.all([
        listAlerts(),
        listAnnouncements(),
        listReadAnnouncementIds(),
        loadAlertPrefs(me).catch(() => state.prefs),
      ]);
      if (userId !== me) return;
      const items = buildFeed(alerts, announcements, new Set(reads));
      const fresh = state.loadedOnce ? items.filter((i) => !i.read && !known.has(i.key)) : [];
      known = new Set(items.map((i) => i.key));
      loadedAt = Date.now();
      publish({ phase: 'ready', items, unread: unreadCount(items), prefs, loadedOnce: true });
      const loud = fresh.find((i) => shouldPlay(prefs.sound, i.severity));
      if (loud) playChime(loud.severity, { sound: soundFor(prefs, loud.severity) });
    } catch (error) {
      if (userId !== me) return;
      reportError(error, { moduleId: 'alerts', code: 'ALERTS_LOAD_FAILED' });
      // Keep what was shown before; only a first load that failed is an error page.
      publish({ phase: state.loadedOnce ? 'ready' : 'failed' });
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

export function refreshAlertsIfStale(maxAgeMs = 60_000): Promise<void> {
  return Date.now() - loadedAt >= maxAgeMs ? refreshAlerts() : Promise.resolve();
}

/** Marks items read. The screen changes only after the server confirms; on failure the old state stays and the error is thrown. */
export async function markItemsRead(targets: FeedItem[]): Promise<void> {
  const unread = targets.filter((i) => !i.read);
  if (unread.length === 0) return;
  await Promise.all([
    markAlertsRead(unread.filter((i) => i.kind === 'alert').map((i) => i.id)),
    markAnnouncementsRead(unread.filter((i) => i.kind === 'announcement').map((i) => i.id)),
  ]);
  const ids = new Set(unread.map((i) => i.key));
  const items = state.items.map((i) => (ids.has(i.key) ? { ...i, read: true } : i));
  publish({ items, unread: unreadCount(items) });
}

export async function savePrefs(next: AlertPrefs): Promise<void> {
  await saveAlertPrefs(next);
  publish({ prefs: next });
}
