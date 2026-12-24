import { describe, expect, it } from 'vitest';
import { entryInputSchema, isEntryId } from '../data/journal.schemas';

const reason = (title: string, body = '') =>
  entryInputSchema.safeParse({ title, body }).error?.issues[0]?.message;

describe('entry input', () => {
  it('trims the title and keeps the text as written', () => {
    expect(entryInputSchema.parse({ title: '  a  ', body: ' line\n ' })).toEqual({
      title: 'a',
      body: ' line\n ',
    });
  });
  it('applies the database limits', () => {
    expect(reason('   ')).toBe('titleRequired');
    expect(reason('x'.repeat(200))).toBeUndefined();
    expect(reason('x'.repeat(201))).toBe('titleTooLong');
    expect(reason('😀'.repeat(200))).toBeUndefined();
    expect(reason('a', 'x'.repeat(20001))).toBe('bodyTooLong');
  });
  it('knows a real id', () => {
    expect(isEntryId('30000000-0000-4000-8000-000000000001')).toBe(true);
    expect(isEntryId('nope')).toBe(false);
  });
});
