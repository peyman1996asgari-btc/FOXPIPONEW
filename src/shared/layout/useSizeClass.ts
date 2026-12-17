import { useSyncExternalStore } from 'react';
import { sizeClassFor } from './breakpoints';
import type { SizeClass } from './breakpoints';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('resize', onChange);
  window.addEventListener('orientationchange', onChange);
  return () => {
    window.removeEventListener('resize', onChange);
    window.removeEventListener('orientationchange', onChange);
  };
}

const getSnapshot = (): SizeClass => sizeClassFor(window.innerWidth);
const getServerSnapshot = (): SizeClass => 'compact';

/** Current size class of the viewport. Layout itself is done in CSS; use this only when the rendered structure must differ. */
export function useSizeClass(): SizeClass {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
