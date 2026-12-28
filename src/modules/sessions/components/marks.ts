import type { SessionId } from '../logic/sessions';

/** One letter per session, drawn on the dial and its card (names do not fit on the rings). */
export const MARKS: Record<SessionId, string> = {
  sydney: 'S',
  tokyo: 'T',
  frankfurt: 'F',
  london: 'L',
  newyork: 'N',
};
