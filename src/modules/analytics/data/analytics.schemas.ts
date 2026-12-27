import { z } from 'zod';

const n = z.number().catch(0);

export const summarySchema = z.object({
  generated_at: z.string(),
  range_days: z.number(),
  bucket: z.enum(['day', 'week', 'month']),
  since: z.string(),
  totals: z.object({
    page_views: n,
    unique_visitors: n,
    registered_users: n,
    new_signups: n,
    confirmed_signups: n,
    active_users: n,
    sign_ins: n,
  }),
  top_pages: z.array(z.object({ path: z.string(), views: n, visitors: n })),
  series: z.array(z.object({ t: z.string(), views: n, visitors: n, signups: n, sign_ins: n })),
});
export type Summary = z.infer<typeof summarySchema>;

export const RANGES = [7, 30, 90, 365] as const;
export const BUCKETS = ['day', 'week', 'month'] as const;
export type Bucket = (typeof BUCKETS)[number];

/** True when nothing at all happened in the range (so the page shows an empty state instead of rows of zeros). */
export const isEmptySummary = (s: Summary): boolean =>
  s.totals.page_views === 0 &&
  s.totals.new_signups === 0 &&
  s.totals.sign_ins === 0 &&
  s.totals.active_users === 0;
