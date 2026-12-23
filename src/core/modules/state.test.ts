import { afterEach, expect, test, vi } from 'vitest';
import { STATUS_POLL_MS, moduleStateStore, startPolling } from './state';

afterEach(() => {
  moduleStateStore.clear();
  moduleStateStore.setLoader(null);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const row = (status: 'enabled' | 'disabled' | 'updating') => ({
  moduleId: 'alpha',
  status,
  message: null,
  eta: null,
});

test('set replaces the snapshot and tells subscribers', () => {
  const before = moduleStateStore.snapshot();
  let calls = 0;
  const off = moduleStateStore.subscribe(() => calls++);
  moduleStateStore.set(row('updating'));
  off();
  moduleStateStore.set(row('enabled'));
  expect(calls).toBe(1);
  expect(moduleStateStore.snapshot()).not.toBe(before);
  expect(moduleStateStore.get('alpha')?.status).toBe('enabled');
});

test('refresh loads rows through the loader', async () => {
  moduleStateStore.setLoader(() => Promise.resolve([row('enabled')]));
  await moduleStateStore.refresh();
  expect(moduleStateStore.get('alpha')?.status).toBe('enabled');
});

test('a failed refresh keeps the last known rows', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  moduleStateStore.set(row('updating'));
  moduleStateStore.setLoader(() => Promise.reject(new Error('offline')));
  await moduleStateStore.refresh();
  expect(moduleStateStore.get('alpha')?.status).toBe('updating');
});

test('polling runs every 60 seconds and stops on cleanup', () => {
  vi.useFakeTimers();
  const run = vi.fn();
  const stop = startPolling(run, STATUS_POLL_MS);
  vi.advanceTimersByTime(STATUS_POLL_MS * 3);
  expect(run).toHaveBeenCalledTimes(3);
  stop();
  vi.advanceTimersByTime(STATUS_POLL_MS);
  expect(run).toHaveBeenCalledTimes(3);
  expect(STATUS_POLL_MS).toBe(60_000);
});

const list = (status: 'enabled' | 'disabled' | 'updating') => [row(status)];

test('phase: idle without a loader, loading, then ready after the first load', async () => {
  expect(moduleStateStore.phase()).toBe('idle');
  moduleStateStore.setLoader(() => Promise.resolve(list('enabled')));
  expect(moduleStateStore.phase()).toBe('loading');
  await moduleStateStore.refresh();
  expect(moduleStateStore.phase()).toBe('ready');
});

test('phase is failed when the first load fails, and recovers on the next success', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  let fail = true;
  moduleStateStore.setLoader(() =>
    fail ? Promise.reject(new Error('offline')) : Promise.resolve(list('enabled')),
  );
  await moduleStateStore.refresh();
  expect(moduleStateStore.phase()).toBe('failed');
  fail = false;
  await moduleStateStore.refresh();
  expect(moduleStateStore.phase()).toBe('ready');
});

test('a failure after a successful load keeps phase ready and the old rows', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  let fail = false;
  moduleStateStore.setLoader(() =>
    fail ? Promise.reject(new Error('offline')) : Promise.resolve(list('updating')),
  );
  await moduleStateStore.refresh();
  fail = true;
  await moduleStateStore.refresh();
  expect(moduleStateStore.phase()).toBe('ready');
  expect(moduleStateStore.get('alpha')?.status).toBe('updating');
});

test('refreshes that overlap share one request', async () => {
  const loader = vi.fn(() => Promise.resolve(list('enabled')));
  moduleStateStore.setLoader(loader);
  await Promise.all([moduleStateStore.refresh(), moduleStateStore.refresh(), moduleStateStore.refresh()]);
  expect(loader).toHaveBeenCalledTimes(1);
});

test('refreshIfStale loads only when the last load is older than the limit', async () => {
  vi.useFakeTimers();
  const loader = vi.fn(() => Promise.resolve(list('enabled')));
  moduleStateStore.setLoader(loader);
  await moduleStateStore.refreshIfStale(STATUS_POLL_MS); // never loaded: loads
  await moduleStateStore.refreshIfStale(STATUS_POLL_MS); // fresh: skips
  expect(loader).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(STATUS_POLL_MS);
  await moduleStateStore.refreshIfStale(STATUS_POLL_MS); // 60 s old: loads
  expect(loader).toHaveBeenCalledTimes(2);
});

test('changing the loader forgets an unfinished load of the old one', async () => {
  let release: (rows: ReturnType<typeof list>) => void = () => undefined;
  moduleStateStore.setLoader(() => new Promise((resolve) => (release = resolve)));
  const pending = moduleStateStore.refresh();
  moduleStateStore.setLoader(null);
  release(list('enabled'));
  await pending;
  expect(moduleStateStore.get('alpha')).toBeUndefined();
  expect(moduleStateStore.phase()).toBe('idle');
});
