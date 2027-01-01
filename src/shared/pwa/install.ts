/** "Install the app": keeps the browser's offer so a button in the settings can use it. */
import { useSyncExternalStore } from 'react';

interface InstallOffer extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let offer: InstallOffer | null = null;
const listeners = new Set<() => void>();
const set = (next: InstallOffer | null) => {
  offer = next;
  listeners.forEach((l) => l());
};

/** Registers the service worker and remembers the install offer. Called once at startup. */
export function startPwa(): void {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    set(event as InstallOffer);
  });
  window.addEventListener('appinstalled', () => set(null));
  if ('serviceWorker' in navigator && import.meta.env.PROD)
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
}

export const isInstalled = (): boolean =>
  typeof window !== 'undefined' &&
  ((window.matchMedia?.('(display-mode: standalone)').matches ?? false) ||
    (navigator as { standalone?: boolean }).standalone === true);

export async function install(): Promise<void> {
  if (!offer) return;
  const current = offer;
  await current.prompt();
  await current.userChoice;
  set(null);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
/** True while the browser lets a button install the app. */
export const useCanInstall = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => offer !== null,
    () => false,
  );
