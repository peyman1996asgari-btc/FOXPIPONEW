// Visitor id: a random number kept in this browser only. It is not tied to an account, email or IP, and it is never sent
// when the browser asks not to be tracked (Do Not Track or Global Privacy Control).
const KEY = 'visitor.foxpipo';
let memory: string | null = null;

export function trackingAllowed(
  nav: Pick<Navigator, 'doNotTrack'> & { globalPrivacyControl?: boolean } = navigator,
): boolean {
  return nav.doNotTrack !== '1' && nav.globalPrivacyControl !== true;
}

const isUuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export function visitorId(storage: Pick<Storage, 'getItem' | 'setItem'> | null = safeStorage()): string {
  try {
    const saved = storage?.getItem(KEY);
    if (isUuid(saved)) return saved;
  } catch {
    // fall through
  }
  const fresh = memory ?? crypto.randomUUID();
  memory = fresh;
  try {
    storage?.setItem(KEY, fresh);
  } catch {
    // The id then lasts only for this page load.
  }
  return fresh;
}

function safeStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export const resetVisitorForTests = (): void => {
  memory = null;
};
