export const DEFAULT_NEXT = '/app';

const hasControlChars = (text: string): boolean =>
  [...text].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127);

/**
 * After sign-in the person goes to `next` only when it is a path inside this app's own areas.
 * It must start with /app or /admin, must not start with // (another site), and must not contain a colon,
 * a backslash or control characters. Everything else becomes /app (architecture 12.2).
 */
export function safeNext(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_NEXT;
  if (!/^\/(app|admin)(?:[/?#]|$)/.test(raw)) return DEFAULT_NEXT;
  if (raw.startsWith('//') || /[:\\]/.test(raw) || hasControlChars(raw)) return DEFAULT_NEXT;
  return raw;
}
