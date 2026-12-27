import { expect, test } from 'vitest';
import { isEmptySummary, summarySchema } from '../data/analytics.schemas';

const base = {
  generated_at: '2026-12-21T00:00:00Z',
  range_days: 30,
  bucket: 'day',
  since: '2026-11-22T00:00:00Z',
  totals: {
    page_views: 0,
    unique_visitors: 0,
    registered_users: 3,
    new_signups: 0,
    confirmed_signups: 0,
    active_users: 0,
    sign_ins: 0,
  },
  top_pages: [],
  series: [],
};

test('the server answer is parsed; missing counters become zero', () => {
  const s = summarySchema.parse({ ...base, totals: { page_views: 5 } });
  expect(s.totals.sign_ins).toBe(0);
  expect(summarySchema.safeParse({ ...base, bucket: 'year' }).success).toBe(false);
});

test('a period with nothing counted is an empty state, even with registered users', () => {
  expect(isEmptySummary(summarySchema.parse(base))).toBe(true);
  expect(isEmptySummary(summarySchema.parse({ ...base, totals: { ...base.totals, page_views: 1 } }))).toBe(
    false,
  );
});
