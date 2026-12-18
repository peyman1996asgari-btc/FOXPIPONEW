export type FormatLocale = 'fa' | 'en';

/** Date and time for display: Gregorian calendar and Latin digits in both languages (architecture 11.5). Returns null for an invalid date. */
export function formatDateTime(iso: string, locale: FormatLocale, timeZone?: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-GB', {
    calendar: 'gregory',
    numberingSystem: 'latn',
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(date);
}
