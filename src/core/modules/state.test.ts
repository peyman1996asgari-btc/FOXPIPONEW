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
