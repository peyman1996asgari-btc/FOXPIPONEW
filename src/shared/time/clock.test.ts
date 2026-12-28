import { afterEach, describe, expect, it, vi } from 'vitest';
import { deviceSkewMs, nowMs, resetClockForTests, syncClock } from './clock';

const answer = (headers: Record<string, string>) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { headers })));

afterEach(() => {
  resetClockForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('internet clock', () => {
  it('corrects a device clock that is two hours ahead', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T15:00:00Z'));
    answer({ date: 'Mon, 28 Dec 2026 13:00:00 GMT' });
    expect(await syncClock('/x')).toBe(true);
    expect(new Date(nowMs()).toISOString()).toBe('2026-12-28T13:00:00.500Z');
    expect(deviceSkewMs()).toBeGreaterThan(7_190_000);
  });

  it('keeps the device clock when the difference is tiny or the header is missing', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-28T13:00:00Z'));
    answer({ date: 'Mon, 28 Dec 2026 13:00:00 GMT' });
    await syncClock('/x');
    expect(deviceSkewMs()).toBe(0);
    answer({});
    expect(await syncClock('/x')).toBe(false);
  });
});
