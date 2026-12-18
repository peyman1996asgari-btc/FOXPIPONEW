import { useSyncExternalStore } from 'react';
import { reportError } from '@/core/errors/report';
import type { ModuleStateRow } from './types';

type Rows = ReadonlyMap<string, ModuleStateRow>;
type Loader = () => Promise<ModuleStateRow[]>;

/** In M2 the module states live in memory. M4 and M6 plug a Supabase loader in through setLoader; nothing else changes. */
let rows: Rows = new Map();
let loader: Loader | null = null;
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
  },
  /** Reloads the rows. On failure the last known rows stay (architecture 9.4). Without a loader there is nothing to reload. */
  async refresh(): Promise<void> {
    if (!loader) return;
    try {
      this.replaceAll(await loader());
    } catch (error) {
      reportError(error, { code: 'MODULE_STATE_REFRESH' });
    }
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export const useModuleStateRows = (): Rows =>
  useSyncExternalStore(moduleStateStore.subscribe, moduleStateStore.snapshot, moduleStateStore.snapshot);

/** Calls `run` every `ms` milliseconds. Returns the stop function. */
export function startPolling(run: () => void, ms: number): () => void {
  const id = setInterval(run, ms);
  return () => clearInterval(id);
}

export const STATUS_POLL_MS = 60_000;
