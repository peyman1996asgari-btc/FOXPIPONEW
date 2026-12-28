import type { ModuleRegistry } from './registry';
import type { ModuleManifest, ShellId } from './types';

// Downloads page code before it is asked for, so switching sections does not wait for the network.
const done = new WeakSet<object>();

function fetchChunk(load: () => Promise<unknown>): void {
  if (done.has(load)) return;
  done.add(load);
  // A failed download is retried by the real page load, which also shows the error.
  load().catch(() => done.delete(load));
}

/** The first page of one module in one shell (used on hover and touch of a menu entry). */
export function prefetchModule(module: ModuleManifest | undefined, shell: ShellId): void {
  for (const route of module?.routes ?? []) if (route.shell === shell) fetchChunk(route.load);
}

/** All pages of the modules in `ids`, once the browser is idle. Returns the cancel function. */
export function prefetchWhenIdle(registry: ModuleRegistry, ids: string[], shell: ShellId): () => void {
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return () => {};
  const timer = setTimeout(() => {
    for (const id of ids) prefetchModule(registry.byId.get(id), shell);
  }, 1500);
  return () => clearTimeout(timer);
}
