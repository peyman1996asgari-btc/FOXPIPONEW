import { z } from 'zod';

/** Limits equal the database constraints of journal_entries. */
export const TITLE_MAX = 200;
export const BODY_MAX = 20000;
export const PAGE_SIZE = 50;

export const entrySummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});
export type EntrySummary = z.infer<typeof entrySummarySchema>;

export const entrySchema = entrySummarySchema.extend({ body: z.string() });
export type Entry = z.infer<typeof entrySchema>;

/** Counted like the database counts (code points, not UTF-16 units). */
const length = (text: string) => [...text].length;

export const entryInputSchema = z.object({
  title: z
    .string()
    .trim()
    .refine((v) => v !== '', 'titleRequired')
    .refine((v) => length(v) <= TITLE_MAX, 'titleTooLong'),
  body: z.string().refine((v) => length(v) <= BODY_MAX, 'bodyTooLong'),
});
export type EntryInput = z.infer<typeof entryInputSchema>;

export const isEntryId = (value: string): boolean => z.uuid().safeParse(value).success;
