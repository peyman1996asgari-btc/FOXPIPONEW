/** The arithmetic of a row that loops: it is drawn several times and jumps back by exactly one set, unseen. */

/** Cards per second would depend on their size, so the speed is in pixels per second. */
export const PIXELS_PER_SECOND = 28;
/** After the person lets go, the row waits this long (longer than a swipe's own momentum pauses). */
export const RESUME_MS = 1200;
/** A finger resting this long was holding the row, not tapping a card. */
export const LONG_PRESS_MS = 450;

/** Sets to draw so that the view stays filled from the start of the second one to the end of it. */
export const copiesFor = (view: number, period: number): number =>
  period > 0 ? Math.ceil(view / period) + 2 : 1;

/** Keeps the position inside the second set, where there is a whole set to swipe to on either side. */
export function wrapPosition(position: number, period: number): number {
  if (period <= 0) return position;
  return period + ((((position - period) % period) + period) % period);
}
