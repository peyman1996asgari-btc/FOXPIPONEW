import { useSyncExternalStore } from 'react';
import { reportError } from '@/core/errors/report';
import type { ModuleStateRow } from './types';

type Rows = ReadonlyMap<string, ModuleStateRow>;
type Loader = () => Promise<ModuleStateRow[]>;

/** Where the first load stands. idle: no loader (Supabase not configured). loading: first load running. ready: loaded at least once. failed: the first load failed and nothing is cached. */
export type StatePhase = 'idle' | 'loading' | 'ready' | 'failed';

/** The module states live in memory; ModuleStateSync plugs the Supabase loader in through setLoader (architecture 9.4). */
let rows: Rows = new Map();
let loader: Loader | null = null;
let phase: StatePhase = 'idle';
let loadedAt = 0;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

const publish = (next: Rows): void => {
  rows = next;
  listeners.forEach((l) => l());
};

export const moduleStateStore = {
  get: (id: string): ModuleStateRow | undefined => rows.get(id),
  snapshot: (): Rows => rows,
  set(row: ModuleStateRow): void {
    publish(new Map(rows).set(row.moduleId, row));
  },
  remove(id: string): void {
    const next = new Map(rows);
    next.delete(id);
    publish(next);
  },
  replaceAll(list: ModuleStateRow[]): void {
    publish(new Map(list.map((r) => [r.moduleId, r])));
  },
  clear(): void {
    publish(new Map());
  },
  setLoader(next: Loader | null): void {
    loader = next;
    inflight = null;
    loadedAt = 0;
    phase = next ? 'loading' : 'idle';
    listeners.forEach((l) => l());
  },
  phase: (): StatePhase => phase,
  /** Reloads the rows. On failure the last known rows stay (architecture 9.4). Several calls at once share one request. Without a loader there is nothing to reload. */
  refresh(): Promise<void> {
    const run = loader;
    if (!run) return Promise.resolve();
    inflight ??= (async () => {
      try {
        const list = await run();
        if (loader !== run) return;
        loadedAt = Date.now();
        phase = 'ready';
        this.replaceAll(list);
      } catch (error) {
        reportError(error, { code: 'MODULE_STATE_REFRESH' });
        if (loader === run && phase === 'loading') {
          phase = 'failed';
          listeners.forEach((l) => l());
        }
      } finally {
        if (loader === run) inflight = null;
      }
    })();
    return inflight;
  },
  /** Reloads only when the last successful load is older than `maxAgeMs` (architecture 9.4: staleTime 60 seconds). */
  refreshIfStale(maxAgeMs: number): Promise<void> {
    return Date.now() - loadedAt >= maxAgeMs ? this.refresh() : Promise.resolve();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export const useModuleStatePhase = (): StatePhase =>
  useSyncExternalStore(moduleStateStore.subscribe, moduleStateStore.phase, moduleStateStore.phase);

export const useModuleStateRows = (): Rows =>
  useSyncExternalStore(moduleStateStore.subscribe, moduleStateStore.snapshot, moduleStateStore.snapshot);

/** Calls `run` every `ms` milliseconds. Returns the stop function. */
export function startPolling(run: () => void, ms: number): () => void {
  const id = setInterval(run, ms);
  return () => clearInterval(id);
}

export const STATUS_POLL_MS = 60_000;
