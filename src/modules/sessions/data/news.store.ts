/** The releases around now, shared by the clock, the calendar, the board and the alerts. */
import { useSyncExternalStore } from 'react';
import { reportError } from '@/core/errors/report';
import { nowMs } from '@/shared/time/clock';
import type { EconEvent, Windows } from '../logic/news';
import { listEvents, readConfig } from './econ.repository';

export interface NewsState {
  /** 'off' when the admins switched the calendar off; 'failed' when it could not be read. */
  phase: 'loading' | 'ready' | 'off' | 'failed';
  events: EconEvent[];
  windows: Windows;
}

const REFRESH_MS = 60_000;
const DAY = 86_400_000;
const INITIAL: NewsState = { phase: 'loading', events: [], windows: { beforeMinutes: 60, resultMinutes: 60 } };

let state = INITIAL;
let loadedAt = 0;
let inflight: Promise<void> | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

const publish = (next: NewsState) => {
  state = next;
  listeners.forEach((l) => l());
};

export const getNews = (): NewsState => state;

export function loadNews(force = false): Promise<void> {
  if (inflight) return inflight;
  if (!force && nowMs() - loadedAt < REFRESH_MS / 2) return Promise.resolve();
  inflight = (async () => {
    try {
      const config = await readConfig();
      const windows = { beforeMinutes: config.before_minutes, resultMinutes: config.result_minutes };
      // Yesterday to a week ahead, the range the providers publish.
      const events = config.enabled ? await listEvents(nowMs() - 2 * DAY, nowMs() + 8 * DAY) : [];
      publish({ phase: config.enabled ? 'ready' : 'off', events: events.filter((e) => !e.hidden), windows });
    } catch (error) {
      reportError(error, { moduleId: 'sessions', code: 'ECON_LOAD_FAILED' });
      publish({ ...state, phase: state.phase === 'ready' ? 'ready' : 'failed' });
    } finally {
      loadedAt = nowMs();
      inflight = null;
    }
  })();
  return inflight;
}

export function subscribeNews(listener: () => void): () => void {
  listeners.add(listener);
  if (!timer) {
    timer = setInterval(() => {
      if (!document.hidden) void loadNews(true);
    }, REFRESH_MS);
    void loadNews();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

export const useNews = (): NewsState => useSyncExternalStore(subscribeNews, getNews, getNews);

export function resetNews(): void {
  state = INITIAL;
  loadedAt = 0;
  inflight = null;
  if (timer) clearInterval(timer);
  timer = undefined;
  listeners.clear();
}
